/**
 * ReminderListener — Async simulated SMS reminder on appointment-booked
 * Owner: M06, A06 | Used by: server.js
 */
const appointmentEvents = require('../events/appointmentEvents');
const smsProvider = require('../services/dummy/smsProvider');
const { dummySmsDelayMs } = require('../config');

/**
 * Handles appointment-booked events asynchronously without blocking HTTP responses.
 * @param {{ appointmentNo: string, doctorName: string, date: Date|string, timeSlot: string, phone?: string }} payload
 */
function handleAppointmentBooked(payload) {
  try {
    const { appointmentNo, doctorName, timeSlot, phone = '9876543210' } = payload || {};
    console.log(`[REMINDER] start ${new Date().toISOString()} ${appointmentNo} (${doctorName}, ${timeSlot})`);

    const timer = setTimeout(async () => {
      try {
        await smsProvider.send({
          to: phone,
          delayMs: 0,
          message: `Reminder: ${appointmentNo} with ${doctorName} at ${timeSlot}`,
        }).catch(() => {});
        console.log(`[REMINDER] done ${new Date().toISOString()} ${appointmentNo}`);
      } catch (err) {
        console.error('[REMINDER] error in timer:', err.message);
      }
    }, dummySmsDelayMs);

    if (typeof timer.unref === 'function') timer.unref();
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
}

appointmentEvents.on('appointment-booked', handleAppointmentBooked);

module.exports = { handleAppointmentBooked };
