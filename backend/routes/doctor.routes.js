/**
 * DoctorSelfRoutes — Linked doctor schedule queue endpoint
 * Owner: A04 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/paginate');

r.use(authGuard, authorize('doctor'));

// GET /api/v1/doctor/appointments
r.get('/appointments', async (req, res, next) => {
  try {
    const doc = await Doctor.findOne({ userId: req.user.id }).lean();
    if (!doc) throw new AppError(404, 'Account not linked to a doctor profile');

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { doctorId: doc._id };

    if (req.query.date !== 'all') {
      const raw = req.query.date ? new Date(String(req.query.date)) : new Date();
      if (!isNaN(raw.getTime())) {
        filter.date = new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate()));
      }
    }
    if (req.query.status) filter.status = req.query.status;

    const [items, total] = await Promise.all([
      Appointment.find(filter).sort({ timeSlot: 1 }).skip(skip).limit(limit).populate('patientId', 'name phone email').lean(),
      Appointment.countDocuments(filter),
    ]);
    res.json({ success: true, doctor: doc, data: items, ...buildMeta(total, page, limit) });
  } catch (e) {
    next(e);
  }
});

module.exports = r;
