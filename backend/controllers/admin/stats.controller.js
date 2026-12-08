/**
 * AdminStatsController — Uncached dashboard metrics via countDocuments and aggregations
 * Owner: A08 | Used by: routes/admin.routes
 */
const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Appointment = require('../../models/Appointment');
const Payment = require('../../models/Payment');

/**
 * GET /api/v1/admin/stats
 */
exports.getStats = async (req, res, next) => {
  try {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const sevenDaysAgo = new Date(todayUtc.getTime() - 6 * 86400000);

    const [
      patients,
      doctors,
      linkedDoctors,
      todayCount,
      todayAppointments,
      statusAgg,
      dailyAgg,
      payAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      Doctor.countDocuments({}),
      Doctor.countDocuments({ userId: { $exists: true, $ne: null } }),
      Appointment.countDocuments({ date: todayUtc }),
      Appointment.find({ date: todayUtc })
        .sort({ timeSlot: 1 })
        .limit(10)
        .populate('patientId', 'name')
        .populate('doctorId', 'name')
        .lean(),
      Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Appointment.aggregate([
        { $match: { date: { $gte: sevenDaysAgo, $lte: todayUtc } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([{ $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    ]);

    const appointmentsByStatus = statusAgg.reduce((acc, s) => { acc[s._id] = s.count; return acc; }, {});
    const dailyMap = new Map(dailyAgg.map((d) => [d._id, d.count]));
    const bookingsLast7Days = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(sevenDaysAgo.getTime() + i * 86400000).toISOString().slice(0, 10);
      return { date: dt, count: dailyMap.get(dt) || 0 };
    });

    const payMap = payAgg.reduce((acc, p) => { acc[p._id] = p; return acc; }, {});
    res.json({
      success: true,
      data: {
        patients,
        doctors,
        linkedDoctors,
        appointmentsByStatus,
        todayCount,
        todayAppointments,
        bookingsLast7Days,
        revenuePaid: payMap.paid?.total || 0,
        revenueRefunded: payMap.refunded?.total || 0,
        pendingPayments: payMap.pending?.count || 0,
      },
    });
  } catch (e) {
    next(e);
  }
};
