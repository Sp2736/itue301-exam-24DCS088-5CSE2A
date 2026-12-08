/**
 * TokenService — Access/refresh token issuance, rotation, reuse detection, and revocation
 * Owner: A02 | Used by: authService, routes/auth, admin users controller
 */
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { jwtSecret, refreshTokenDays } = require('../config');

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const signAccess = (u) => jwt.sign({ id: u._id, role: u.role }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
const safeUser = (u) => ({ _id: u._id, id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, isActive: u.isActive });

/**
 * Issue a random refresh token and persist its SHA-256 hash.
 * @param {string} userId
 * @returns {Promise<string>}
 */
exports.issueRefreshToken = async (userId) => {
  const raw = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + refreshTokenDays * 86400000);
  await RefreshToken.create({ userId, tokenHash: sha256(raw), expiresAt });
  return raw;
};

/**
 * Rotate a refresh token; reuse of a revoked token revokes the entire user token family.
 * @param {string} rawToken
 */
exports.rotateRefreshToken = async (rawToken) => {
  if (typeof rawToken !== 'string' || !rawToken) throw new AppError(401, 'Refresh token required');
  const doc = await RefreshToken.findOne({ tokenHash: sha256(rawToken) });
  if (!doc) throw new AppError(401, 'Invalid refresh token');

  if (doc.revokedAt) {
    // Reuse detected: revoke every active refresh token belonging to this user
    await RefreshToken.updateMany({ userId: doc.userId, revokedAt: null }, { revokedAt: new Date() });
    throw new AppError(401, 'Refresh token reused');
  }
  if (doc.expiresAt <= new Date()) throw new AppError(401, 'Refresh token expired');

  const user = await User.findById(doc.userId);
  if (!user || user.isActive === false) throw new AppError(401, 'Account unavailable');

  doc.revokedAt = new Date();
  await doc.save();

  const refreshToken = await exports.issueRefreshToken(user._id);
  return { token: signAccess(user), refreshToken, user: safeUser(user) };
};

/**
 * Revoke a single refresh token on logout.
 * @param {string} rawToken
 */
exports.revokeRefreshToken = async (rawToken) => {
  if (typeof rawToken !== 'string' || !rawToken) return;
  await RefreshToken.updateOne({ tokenHash: sha256(rawToken), revokedAt: null }, { revokedAt: new Date() });
};

/**
 * Revoke all active refresh tokens for a user (used on deactivation or password reset).
 * @param {string} userId
 */
exports.revokeAllForUser = async (userId) => {
  await RefreshToken.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
};

exports.signAccess = signAccess;
exports.safeUser = safeUser;
