/**
 * ReminderListener — Async simulated SMS reminder on appointment-booked
 * Owner: M06 | Used by: server.js
 */
const appointmentEvents = require('../events/appointmentEvents');

const REMINDER_DELAY_MS = 2000;

/**
 * Handles appointment-booked events asynchronously without blocking HTTP responses.
 * @param {{ appointmentNo: string, doctorName: string, date: Date|string, timeSlot: string }} payload
 */
function handleAppointmentBooked(payload) {
  try {
    const { appointmentNo, doctorName, timeSlot } = payload || {};
    console.log(`[REMINDER] start ${new Date().toISOString()} ${appointmentNo} (${doctorName}, ${timeSlot})`);

    const timer = setTimeout(() => {
      try {
        console.log(`[REMINDER] done ${new Date().toISOString()} ${appointmentNo}`);
      } catch (err) {
        console.error('[REMINDER] error in timer:', err.message);
      }
    }, REMINDER_DELAY_MS);

    // Avoid keeping test processes alive solely for background reminder timers
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
}

appointmentEvents.on('appointment-booked', handleAppointmentBooked);

module.exports = { handleAppointmentBooked, REMINDER_DELAY_MS };
