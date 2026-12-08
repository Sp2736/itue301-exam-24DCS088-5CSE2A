/**
 * RefreshToken — Hashed refresh tokens with TTL auto-cleanup and reuse tracking
 * Owner: A02 | Used by: tokenService
 */
const mongoose = require('mongoose');

const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
}, { timestamps: true });

s.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('RefreshToken', s);
