/**
 * AuthService — Patient registration and credential verification with JWT
 * Owner: M01 | Used by: routes/auth
 */
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { jwtSecret } = require('../config');

const sign = (u) => jwt.sign({ id: u._id, role: u.role }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
const safe = (u) => ({ _id: u._id, id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });

/**
 * Register a new patient account. Role is always forced to 'patient'.
 * @param {{ name: string, email: string, password: string, phone?: string }} input
 * @returns {Promise<{ token: string, user: object }>}
 */
exports.register = async ({ name, email, password, phone }) => {
  const errors = [];
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) errors.push('name must be 1-100 characters');
  if (typeof email !== 'string' || !email.trim() || email.trim().length > 254) errors.push('email must be valid');
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) errors.push('password must be 6-128 characters');
  if (phone !== undefined && typeof phone !== 'string') errors.push('phone must be a string');
  if (errors.length) throw new AppError(400, 'Validation failed', errors);

  const hash = await bcrypt.hash(password, 10);
  const u = await User.create({ name: name.trim(), email: email.trim(), phone, password: hash, role: 'patient' });
  return { token: sign(u), user: safe(u) };
};

/**
 * Authenticate a user by email and password and issue a 1h JWT.
 * @param {{ email: string, password: string }} input
 * @returns {Promise<{ token: string, user: object }>}
 */
exports.login = async ({ email, password }) => {
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new AppError(401, 'Invalid email or password');
  }
  const u = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!u || !(await bcrypt.compare(password, u.password))) {
    throw new AppError(401, 'Invalid email or password');
  }
  if (u.isActive === false) {
    throw new AppError(403, 'Account deactivated');
  }
  if (typeof u.save === 'function') {
    u.lastLoginAt = new Date();
    await u.save();
  }
  return { token: sign(u), user: safe(u) };
};
