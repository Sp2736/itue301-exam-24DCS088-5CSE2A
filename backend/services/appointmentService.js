/**
 * AppointmentService — Booking, patient listing, cancellation, and status transitions
 * Owner: M03, M04, M05, M06 | Used by: routes/appointments
 */
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT = { booked: 'checked-in', 'checked-in': 'in-consultation', 'in-consultation': 'completed' };
const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid appointment id');
};

/**
 * Book an appointment with server-side fee calculation, clash check, and async reminder event.
 * @param {string} patientId
 * @param {{ doctorId: string, date: Date, timeSlot: string, visitType?: string }} input
 */
exports.book = async (patientId, { doctorId, date, timeSlot, visitType = 'in-person' }) => {
  const doc = await Doctor.findById(doctorId).lean();
  if (!doc) throw new AppError(400, 'Doctor not found');
  if (!doc.isAvailable) throw new AppError(400, 'Doctor is not available');
  const existing = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } }).lean();
  if (existing) throw new AppError(409, 'Slot already booked');

  const fee = visitType === 'video' ? Math.round(doc.consultationFee * 0.8) : doc.consultationFee;
  const appointmentNo = 'MS' + Date.now() + Math.floor(1000 + Math.random() * 9000);
  const created = await Appointment.create({ appointmentNo, patientId, doctorId, date, timeSlot, visitType, fee });

  // Fire-and-forget: respond 201 immediately without waiting on the reminder listener
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: created.appointmentNo,
    doctorName: doc.name,
    date: created.date,
    timeSlot: created.timeSlot,
  });

  return created;
};

/**
 * List the authenticated patient's appointments sorted by date descending.
 * @param {string} patientId
 */
exports.listMine = (patientId) =>
  Appointment.find({ patientId }).sort({ date: -1 }).populate('doctorId', 'name specialization').lean();

/**
 * Cancel a booked appointment owned by the requesting patient.
 * @param {string} id
 * @param {{ id: string, role: string }} user
 */
exports.cancel = async (id, user) => {
  checkId(id);
  const a = await Appointment.findById(id);
  if (!a) throw new AppError(404, 'Appointment not found');
  if (String(a.patientId) !== String(user.id)) throw new AppError(403, 'Not your appointment');
  if (a.status !== 'booked') throw new AppError(400, 'Only booked appointments can be cancelled');
  a.status = 'cancelled';
  await a.save();
  return a.populate('doctorId', 'name specialization');
};

/**
 * Advance an appointment to its next legal status.
 * @param {string} id
 */
exports.advance = async (id, user) => {
  checkId(id);
  const a = await Appointment.findById(id);
  if (!a) throw new AppError(404, 'Appointment not found');
  if (user && user.role !== 'admin') {
    const doc = await Doctor.findById(a.doctorId).lean();
    if (doc && doc.userId && String(doc.userId) !== String(user.id)) {
      throw new AppError(403, 'Forbidden');
    }
  }
  const next = NEXT[a.status];
  if (!next) throw new AppError(400, `Cannot advance from ${a.status}`);
  a.status = next;
  await a.save();
  return a;
};
