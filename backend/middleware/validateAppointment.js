/**
 * ValidateAppointment — Pre-DB request body validation for booking
 * Owner: M03 | Used by: routes/appointments
 */
const mongoose = require('mongoose');

const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const TYPES = ['in-person', 'video'];
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseUtcMidnight(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const m = ISO_DATE_RE.exec(trimmed);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const day = Number(m[3]);
    const d = new Date(Date.UTC(y, mo - 1, day));
    if (d.getUTCFullYear() !== y || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== day) return null;
    return d;
  }
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return null;
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

module.exports = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (typeof doctorId !== 'string' || !mongoose.isValidObjectId(doctorId)) {
    errors.push('doctorId must be a valid id');
  }

  const dd = parseUtcMidnight(date);
  if (!dd) {
    errors.push('date must be valid');
  } else {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (dd < today) errors.push('date cannot be in the past');
    else req.body.date = dd;
  }

  if (typeof timeSlot !== 'string' || !SLOTS.includes(timeSlot)) {
    errors.push('timeSlot not allowed');
  }
  if (visitType !== undefined && (typeof visitType !== 'string' || !TYPES.includes(visitType))) {
    errors.push('visitType not allowed');
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Validation failed', messages: errors, errors });
  }
  next();
};
