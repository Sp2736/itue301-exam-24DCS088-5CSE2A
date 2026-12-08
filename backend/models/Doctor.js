/**
 * Doctor — Mongoose schema for clinic doctors, consultation fees, availability, and user link
 * Owner: M02, A04 | Used by: doctorService, appointmentService, admin doctors controller
 */
const mongoose = require('mongoose');

module.exports = mongoose.model('Doctor', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  consultationFee: { type: Number, required: true, min: 100, max: 5000 },
  isAvailable: { type: Boolean, default: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true, default: undefined },
}, { timestamps: true }));
