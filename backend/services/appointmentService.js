/**
 * AppointmentService — Booking, patient listing, cancellation, rescheduling, and status transitions
 * Owner: M03, M04, M05, M06, A05 | Used by: routes/appointments, admin appointments controller
 */
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const appointmentEvents = require('../events/appointmentEvents');
const paymentService = require('./paymentService');

const NEXT = { booked: 'checked-in', 'checked-in': 'in-consultation', 'in-consultation': 'completed' };
const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid appointment id');
};

const makeSlotLock = (doctorId, date, timeSlot) => {
  const iso = new Date(date).toISOString().slice(0, 10);
  return `${doctorId}|${iso}|${timeSlot}`;
};

/**
 * Book an appointment with server-side fee calculation, slotLock, clash check, and event emit.
 * @param {string} patientId
 * @param {{ doctorId: string, date: Date, timeSlot: string, visitType?: string }} input
 */
exports.book = async (patientId, { doctorId, date, timeSlot, visitType = 'in-person' }) => {
  const doc = await Doctor.findById(doctorId).lean();
  if (!doc) throw new AppError(400, 'Doctor not found');
  if (!doc.isAvailable) throw new AppError(400, 'Doctor is not available');
  const existing = await Appointment.findOne(/** @type {any} */ ({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })).lean();
  if (existing) throw new AppError(409, 'Slot already booked');

  const fee = visitType === 'video' ? Math.round(doc.consultationFee * 0.8) : doc.consultationFee;
  const appointmentNo = 'MS' + Date.now() + Math.floor(1000 + Math.random() * 9000);
  const slotLock = makeSlotLock(doctorId, date, timeSlot);
  /** @type {any} */
  const created = await Appointment.create(/** @type {any} */ ({ appointmentNo, patientId, doctorId, date, timeSlot, visitType, fee, slotLock }));

  // Fire-and-forget: respond 201 immediately without waiting on reminder listener
  appointmentEvents.emit('appointment-booked', {
    appointmentId: created._id,
    patientId,
    doctorId,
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
 * Cancel a booked appointment owned by the requesting patient (or any booked for admin).
 * @param {string} id
 * @param {{ id: string, role: string }} user
 */
exports.cancel = async (id, user) => {
  checkId(id);
  const a = await Appointment.findById(id);
  if (!a) throw new AppError(404, 'Appointment not found');
  if (user.role !== 'admin' && String(a.patientId) !== String(user.id)) {
    throw new AppError(403, 'Not your appointment');
  }
  if (a.status !== 'booked') throw new AppError(400, 'Only booked appointments can be cancelled');
  a.status = 'cancelled';
  a.slotLock = undefined;
  await a.save();
  await paymentService.refundForAppointment(a._id, a.appointmentNo).catch(() => {});
  const populated = await a.populate('doctorId', 'name specialization');
  appointmentEvents.emit('appointment-cancelled', {
    appointmentId: a._id,
    patientId: a.patientId,
    doctorId: a.doctorId,
    appointmentNo: a.appointmentNo,
    date: a.date,
    timeSlot: a.timeSlot,
  });
  return populated;
};

/**
 * Reschedule a booked appointment to a new future date and slot (fee and visitType unchanged).
 * @param {string} id
 * @param {{ id: string, role: string }} user
 * @param {{ date: string|Date, timeSlot: string }} input
 */
exports.reschedule = async (id, user, { date, timeSlot }) => {
  checkId(id);
  const a = await Appointment.findById(id);
  if (!a) throw new AppError(404, 'Appointment not found');
  if (user.role !== 'admin' && String(a.patientId) !== String(user.id)) {
    throw new AppError(403, 'Not your appointment');
  }
  if (a.status !== 'booked') throw new AppError(400, 'Only booked appointments can be rescheduled');
  if (!SLOTS.includes(timeSlot)) throw new AppError(400, 'timeSlot not allowed');

  const d = new Date(date);
  if (!date || isNaN(d.getTime())) throw new AppError(400, 'date must be valid');
  const nextDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (nextDate < today) throw new AppError(400, 'date cannot be in the past');

  const sameSlot = new Date(a.date).getTime() === nextDate.getTime() && a.timeSlot === timeSlot;
  if (sameSlot) throw new AppError(400, 'New date and time slot must differ from current');

  const doc = await Doctor.findById(a.doctorId).lean();
  if (!doc || !doc.isAvailable) throw new AppError(400, 'Doctor is not available');

  const clash = await Appointment.findOne(/** @type {any} */ ({
    _id: { $ne: a._id },
    doctorId: a.doctorId,
    date: nextDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  })).lean();
  if (clash) throw new AppError(409, 'Slot already booked');

  const oldDate = a.date;
  const oldTimeSlot = a.timeSlot;
  a.date = nextDate;
  a.timeSlot = /** @type {any} */ (timeSlot);
  a.slotLock = makeSlotLock(a.doctorId, nextDate, timeSlot);
  await a.save();

  appointmentEvents.emit('appointment-rescheduled', {
    appointmentId: a._id,
    patientId: a.patientId,
    doctorId: a.doctorId,
    appointmentNo: a.appointmentNo,
    oldDate,
    oldTimeSlot,
    newDate: a.date,
    newTimeSlot: a.timeSlot,
  });

  return a.populate('doctorId', 'name specialization');
};

/**
 * Advance an appointment to its next legal status.
 * @param {string} id
 * @param {{ id: string, role: string }} [user]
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

  appointmentEvents.emit('appointment-status-changed', {
    appointmentId: a._id,
    patientId: a.patientId,
    doctorId: a.doctorId,
    appointmentNo: a.appointmentNo,
    status: a.status,
  });

  return a;
};

exports.makeSlotLock = makeSlotLock;
