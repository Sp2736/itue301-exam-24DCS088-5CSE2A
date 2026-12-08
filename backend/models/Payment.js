/**
 * Payment — Dummy payment records per appointment with partial paid uniqueness
 * Owner: A07 | Used by: paymentService, admin stats controller
 */
const mongoose = require('mongoose');

const s = new mongoose.Schema({
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true, index: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  method: { type: String, enum: ['card', 'upi', 'cash-at-clinic'], required: true },
  status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  transactionId: { type: String },
  last4: { type: String },
  failureReason: { type: String },
  paidAt: { type: Date },
  refundedAt: { type: Date },
}, { timestamps: true });

s.index({ appointmentId: 1 }, { unique: true, partialFilterExpression: { status: 'paid' } });

module.exports = mongoose.model('Payment', s);
