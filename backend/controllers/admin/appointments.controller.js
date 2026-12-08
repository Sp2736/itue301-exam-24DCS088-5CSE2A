/**
 * AdminAppointmentsController — Searchable, paginated appointment management for admins
 * Owner: A05 | Used by: routes/admin.routes
 */
const mongoose = require('mongoose');
const Appointment = require('../../models/Appointment');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const { parsePagination, buildMeta } = require('../../utils/paginate');
const escapeRegex = require('../../utils/escapeRegex');
const appointmentService = require('../../services/appointmentService');

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid appointment id');
};

/**
 * GET /api/v1/admin/appointments
 */
exports.listAppointments = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.visitType) filter.visitType = req.query.visitType;
    if (req.query.doctorId && mongoose.isValidObjectId(req.query.doctorId)) filter.doctorId = req.query.doctorId;

    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) {
        const d = new Date(String(req.query.from));
        if (!isNaN(d.getTime())) filter.date.$gte = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      }
      if (req.query.to) {
        const d = new Date(String(req.query.to));
        if (!isNaN(d.getTime())) filter.date.$lte = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      }
      if (!Object.keys(filter.date).length) delete filter.date;
    }

    const q = escapeRegex(req.query.q);
    if (q) {
      const matchingUsers = await User.find({ $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }] })
        .select('_id')
        .limit(50)
        .lean();
      const userIds = matchingUsers.map((u) => u._id);
      filter.$or = [{ appointmentNo: new RegExp(`^${q}`, 'i') }, { patientId: { $in: userIds } }];
    }

    const [items, total] = await Promise.all([
      Appointment.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('patientId', 'name email')
        .populate('doctorId', 'name specialization')
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    res.json({ success: true, data: items, ...buildMeta(total, page, limit) });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/v1/admin/appointments/:id
 */
exports.getAppointment = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const appt = await Appointment.findById(req.params.id)
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization')
      .lean();
    if (!appt) throw new AppError(404, 'Appointment not found');
    res.json({ success: true, data: appt });
  } catch (e) {
    next(e);
  }
};

/**
 * PATCH /api/v1/admin/appointments/:id/cancel
 */
exports.cancelAppointment = async (req, res, next) => {
  try {
    res.json({ success: true, data: await appointmentService.cancel(req.params.id, req.user) });
  } catch (e) {
    next(e);
  }
};

/**
 * PATCH /api/v1/admin/appointments/:id/status
 */
exports.advanceAppointment = async (req, res, next) => {
  try {
    res.json({ success: true, data: await appointmentService.advance(req.params.id, req.user) });
  } catch (e) {
    next(e);
  }
};
