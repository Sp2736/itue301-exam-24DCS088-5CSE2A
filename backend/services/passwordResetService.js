/**
 * PasswordResetService — Dummy forgot-password and single-use reset flow
 * Owner: A02, A03 | Used by: routes/auth, admin users controller
 */
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const PasswordReset = require('../models/PasswordReset');
const Notification = require('../models/Notification');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const emailProvider = require('./dummy/emailProvider');
const tokenService = require('./tokenService');
const { demoMode, frontendUrl, resetTokenMinutes } = require('../config');

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');

/**
 * Request a password reset link; always returns the same generic response to prevent enumeration.
 * @param {string} email
 * @returns {Promise<{ message: string, resetLink?: string }>}
 */
exports.requestReset = async (email) => {
  const generic = { message: 'If that email exists, a reset link has been sent.' };
  if (typeof email !== 'string' || !email.trim()) return generic;

  const user = await User.findOne({ email: email.trim().toLowerCase(), isActive: { $ne: false } });
  if (!user) return generic;

  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + resetTokenMinutes * 60000);
  await PasswordReset.create({ userId: user._id, tokenHash: sha256(rawToken), expiresAt });

  const resetLink = `${frontendUrl}/reset-password/${rawToken}`;
  const body = `Reset your MediSlot password: ${resetLink} (expires in ${resetTokenMinutes} minutes).`;
  await emailProvider.send({ to: user.email, subject: 'MediSlot password reset', text: body });

  try {
    await Notification.create({
      userId: user._id,
      channel: 'email',
      type: 'password-reset',
      title: 'Password reset requested',
      body,
      to: user.email,
      status: 'sent',
      attempts: 1,
      sentAt: new Date(),
    });
  } catch (err) {
    console.error('[PASSWORD-RESET] notification log failed:', err.message);
  }

  return demoMode ? { ...generic, resetLink } : generic;
};

/**
 * Validate reset token, update password, mark token used, and revoke all refresh tokens.
 * @param {string} rawToken
 * @param {string} newPassword
 */
exports.confirmReset = async (rawToken, newPassword) => {
  if (typeof rawToken !== 'string' || !rawToken.trim()) {
    throw new AppError(400, 'Reset token is required');
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    throw new AppError(400, 'Password must be 8-128 characters');
  }

  const doc = await PasswordReset.findOne({ tokenHash: sha256(rawToken.trim()) });
  if (!doc || doc.usedAt || doc.expiresAt <= new Date()) {
    throw new AppError(400, 'Invalid or expired reset token');
  }

  const user = await User.findById(doc.userId);
  if (!user) throw new AppError(400, 'Invalid or expired reset token');

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  doc.usedAt = new Date();
  await doc.save();

  await tokenService.revokeAllForUser(user._id);
  return { message: 'Password updated successfully' };
};
