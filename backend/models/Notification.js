/**
 * Notification — Stored in-app, SMS, and email notification log
 * Owner: A06, A02 | Used by: passwordResetService, notificationListener, notificationService
 */
const mongoose = require('mongoose');

const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  channel: { type: String, enum: ['sms', 'email', 'in-app'], required: true },
  type: {
    type: String,
    enum: ['appointment-booked', 'appointment-cancelled', 'appointment-rescheduled', 'appointment-status-changed', 'payment-paid', 'payment-refunded', 'password-reset'],
    required: true,
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  to: { type: String },
  status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' },
  attempts: { type: Number, default: 0 },
  isRead: { type: Boolean, default: false },
  meta: { type: Object, default: {} },
  sentAt: { type: Date },
}, { timestamps: true });

s.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', s);
