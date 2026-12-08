/**
 * AdminUsersController — Admin CRUD, activation toggle, and password-reset trigger
 * Owner: A03 | Used by: routes/admin.routes
 */
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../../models/User');
const Doctor = require('../../models/Doctor');
const Appointment = require('../../models/Appointment');
const AppError = require('../../utils/AppError');
const { parsePagination, buildMeta } = require('../../utils/paginate');
const escapeRegex = require('../../utils/escapeRegex');
const tokenService = require('../../services/tokenService');
const passwordResetService = require('../../services/passwordResetService');

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid user id');
};

/**
 * GET /api/v1/admin/users
 */
exports.listUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (req.query.role && ['patient', 'doctor', 'admin'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.isActive === 'true' || req.query.isActive === 'false') {
      filter.isActive = req.query.isActive === 'true';
    }
    const q = escapeRegex(req.query.q);
    if (q) {
      const re = new RegExp(q, 'i');
      filter.$or = [{ name: re }, { email: re }, { phone: re }];
    }

    const [items, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, data: items, ...buildMeta(total, page, limit) });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/v1/admin/users/:id
 */
exports.getUser = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const user = await User.findById(req.params.id).lean();
    if (!user) throw new AppError(404, 'User not found');

    const counts = await Appointment.aggregate([
      { $match: { patientId: user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const appointmentCounts = counts.reduce((acc, c) => { acc[c._id] = c.count; return acc; }, {});
    res.json({ success: true, data: { ...user, appointmentCounts } });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/v1/admin/users
 */
exports.createUser = async (req, res, next) => {
  try {
    const { name, email, phone, password, role = 'patient' } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) throw new AppError(400, 'name is required');
    if (typeof email !== 'string' || !email.trim()) throw new AppError(400, 'email is required');
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      throw new AppError(400, 'password must be 6-128 characters');
    }
    if (!['patient', 'doctor', 'admin'].includes(role)) throw new AppError(400, 'Invalid role');

    const hash = await bcrypt.hash(password, 10);
    const u = await User.create({ name: name.trim(), email: email.trim(), phone, password: hash, role, isActive: true });
    res.status(201).json({ success: true, data: tokenService.safeUser(u) });
  } catch (e) {
    next(e);
  }
};

/**
 * PATCH /api/v1/admin/users/:id
 */
exports.updateUser = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError(404, 'User not found');

    const { name, phone, role } = req.body || {};
    if (role !== undefined && role !== user.role) {
      if (!['patient', 'doctor', 'admin'].includes(role)) throw new AppError(400, 'Invalid role');
      if (user.role === 'admin' && role !== 'admin') {
        if (String(user._id) === String(req.user.id)) throw new AppError(409, 'Cannot demote yourself');
        const activeAdmins = await User.countDocuments({ role: 'admin', isActive: { $ne: false } });
        if (activeAdmins <= 1) throw new AppError(409, 'Cannot demote the last active admin');
      }
      if (user.role === 'doctor' && role !== 'doctor') {
        const linked = await Doctor.findOne({ userId: user._id }).lean();
        if (linked) throw new AppError(409, 'Unlink doctor profile before changing role');
      }
      user.role = role;
    }
    if (typeof name === 'string' && name.trim()) user.name = name.trim();
    if (phone !== undefined) user.phone = phone;

    await user.save();
    res.json({ success: true, data: tokenService.safeUser(user) });
  } catch (e) {
    next(e);
  }
};

/**
 * PATCH /api/v1/admin/users/:id/status
 */
exports.updateUserStatus = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') throw new AppError(400, 'isActive boolean required');

    const user = await User.findById(req.params.id);
    if (!user) throw new AppError(404, 'User not found');

    if (!isActive) {
      if (String(user._id) === String(req.user.id)) throw new AppError(409, 'Cannot deactivate yourself');
      if (user.role === 'admin') {
        const activeAdmins = await User.countDocuments({ role: 'admin', isActive: { $ne: false } });
        if (activeAdmins <= 1) throw new AppError(409, 'Cannot deactivate the last active admin');
      }
      await tokenService.revokeAllForUser(user._id);
    }

    user.isActive = isActive;
    await user.save();
    res.json({ success: true, data: tokenService.safeUser(user) });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/v1/admin/users/:id/send-reset
 */
exports.sendUserReset = async (req, res, next) => {
  try {
    checkId(req.params.id);
    const user = await User.findById(req.params.id).lean();
    if (!user) throw new AppError(404, 'User not found');
    const out = await passwordResetService.requestReset(user.email);
    res.json({ success: true, ...out });
  } catch (e) {
    next(e);
  }
};
