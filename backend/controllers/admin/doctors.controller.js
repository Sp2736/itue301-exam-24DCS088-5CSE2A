/**
 * AdminDoctorsController — Admin doctor CRUD, delete guard, and doctor-user linking
 * Owner: A04 | Used by: routes/admin.routes
 */
const mongoose = require('mongoose');
const Doctor = require('../../models/Doctor');
const User = require('../../models/User');
const Appointment = require('../../models/Appointment');
const AppError = require('../../utils/AppError');
const escapeRegex = require('../../utils/escapeRegex');
const { cache, DOCTORS_CACHE_KEY } = require('../../config/cache');

const checkId = (id, label = 'doctor') => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, `Invalid ${label} id`);
};

/**
 * GET /api/v1/admin/doctors (uncached)
 */
exports.listDoctors = async (req, res, next) => {
  try {
    const filter = {};
    const q = escapeRegex(req.query.q);
    if (q) {
      const re = new RegExp(q, 'i');
      filter.$or = [{ name: re }, { specialization: re }];
    }
    if (req.query.isAvailable === 'true' || req.query.isAvailable === 'false') {
      filter.isAvailable = req.query.isAvailable === 'true';
    }
    if (req.query.linked === 'true') filter.userId = { $exists: true, $ne: null };
    if (req.query.linked === 'false') filter.userId = { $exists: false };

    const docs = await Doctor.find(filter).sort({ name: 1 }).populate('userId', 'name email').lean();
    res.json({ success: true, data: docs });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/v1/admin/doctors
 */
exports.createDoctor = async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable = true } = req.body || {};
    const doc = await Doctor.create({ name, specialization, consultationFee, isAvailable });
    cache.del(DOCTORS_CACHE_KEY);
    res.status(201).json({ success: true, data: doc });
  } catch (e) {
    next(e);
  }
};

/**
 * PUT /api/v1/admin/doctors/:id
 */
exports.updateDoctor = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const { name, specialization, consultationFee, isAvailable } = req.body || {};
    const doc = await Doctor.findById(req.params.id);
    if (!doc) throw new AppError(404, 'Doctor not found');
    if (name !== undefined) doc.name = name;
    if (specialization !== undefined) doc.specialization = specialization;
    if (consultationFee !== undefined) doc.consultationFee = consultationFee;
    if (isAvailable !== undefined) doc.isAvailable = isAvailable;
    await doc.save();
    cache.del(DOCTORS_CACHE_KEY);
    res.json({ success: true, data: doc });
  } catch (e) {
    next(e);
  }
};

/**
 * DELETE /api/v1/admin/doctors/:id
 */
exports.deleteDoctor = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const doc = await Doctor.findById(req.params.id);
    if (!doc) throw new AppError(404, 'Doctor not found');
    const open = await Appointment.findOne({
      doctorId: doc._id,
      status: { $in: ['booked', 'checked-in', 'in-consultation'] },
    }).lean();
    if (open) throw new AppError(409, 'Doctor has active appointments and cannot be deleted');
    await Doctor.deleteOne({ _id: doc._id });
    cache.del(DOCTORS_CACHE_KEY);
    res.json({ success: true, message: 'Doctor deleted' });
  } catch (e) {
    next(e);
  }
};

/**
 * PATCH /api/v1/admin/doctors/:id/link-user
 */
exports.linkUser = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const { userId } = req.body || {};
    checkId(userId, 'user');

    const [doc, user] = await Promise.all([
      Doctor.findById(req.params.id),
      User.findById(userId).lean(),
    ]);
    if (!doc) throw new AppError(404, 'Doctor not found');
    if (!user || user.role !== 'doctor' || user.isActive === false) {
      throw new AppError(400, 'Target user must be an active doctor account');
    }
    if (doc.userId && String(doc.userId) !== String(userId)) {
      throw new AppError(409, 'Doctor is already linked to a user');
    }
    const other = await Doctor.findOne({ userId, _id: { $ne: doc._id } }).lean();
    if (other) throw new AppError(409, 'User is already linked to another doctor');

    doc.userId = user._id;
    await doc.save();
    cache.del(DOCTORS_CACHE_KEY);
    res.json({ success: true, data: doc });
  } catch (e) {
    next(e);
  }
};

/**
 * DELETE /api/v1/admin/doctors/:id/link-user
 */
exports.unlinkUser = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const doc = await Doctor.findByIdAndUpdate(req.params.id, { $unset: { userId: 1 } }, { new: true });
    if (!doc) throw new AppError(404, 'Doctor not found');
    cache.del(DOCTORS_CACHE_KEY);
    res.json({ success: true, data: doc });
  } catch (e) {
    next(e);
  }
};
