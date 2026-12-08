/**
 * User — Mongoose schema for patient, doctor, and admin accounts
 * Owner: M01, A01 | Used by: authService, admin users controller, seed scripts
 */
const mongoose = require('mongoose');

module.exports = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: [true, 'name is required'], trim: true },
  email: { type: String, required: [true, 'email is required'], unique: true, lowercase: true, trim: true },
  password: { type: String, required: [true, 'password is required'], select: false },
  phone: { type: String, match: [/^\d{10}$/, 'phone must be 10 digits'] },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  isActive: { type: Boolean, default: true },
  lastLoginAt: { type: Date },
}, { timestamps: true }));
