/**
 * BackfillSlotLock — Idempotent script setting slotLock on non-cancelled appointments
 * Owner: A05 | Used by: node scripts/backfillSlotLock.js
 */
const mongoose = require('mongoose');
const { mongoUri } = require('../config');
const Appointment = require('../models/Appointment');
const { makeSlotLock } = require('../services/appointmentService');

(async () => {
  await mongoose.connect(mongoUri);
  const pending = await Appointment.find({
    status: { $ne: 'cancelled' },
    slotLock: { $exists: false },
  }).lean();

  let updated = 0;
  for (const a of pending) {
    await Appointment.updateOne(
      { _id: a._id, slotLock: { $exists: false } },
      { $set: { slotLock: makeSlotLock(a.doctorId, a.date, a.timeSlot) } }
    );
    updated++;
  }
  console.log(`[BACKFILL] Updated ${updated} appointments`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
