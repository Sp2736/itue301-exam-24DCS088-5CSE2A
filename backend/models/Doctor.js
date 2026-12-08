/**
 * Doctor — Mongoose schema for clinic doctors, consultation fees, and availability
 * Owner: M02 | Used by: doctorService, appointmentService, seed.js
 */
const mongoose = require('mongoose');
module.exports = mongoose.model('Doctor', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  consultationFee: { type: Number, required: true, min: 100, max: 5000 },
  isAvailable: { type: Boolean, default: true },
}, { timestamps: true }));
