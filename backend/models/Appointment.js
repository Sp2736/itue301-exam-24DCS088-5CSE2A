/**
 * Appointment — Mongoose schema and indexes for clinic bookings and slot locks
 * Owner: M03, A05 | Used by: appointmentService, admin appointments controller, seed scripts
 */
const mongoose = require('mongoose');

const s = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, required: true, enum: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'] },
  visitType: { type: String, enum: ['in-person', 'video'], default: 'in-person' },
  fee: { type: Number, min: 0 },
  status: { type: String, enum: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'], default: 'booked' },
  slotLock: { type: String, unique: true, sparse: true, default: undefined },
}, { timestamps: true });

s.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } },
  }
);
s.index({ patientId: 1, date: -1 });
s.index({ status: 1, date: -1 });

module.exports = mongoose.model('Appointment', s);
