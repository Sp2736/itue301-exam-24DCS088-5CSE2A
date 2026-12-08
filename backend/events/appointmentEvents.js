/**
 * AppointmentEvents — Shared EventEmitter subclass for booking events
 * Owner: M06 | Used by: appointmentService, reminderListener
 */
const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

module.exports = new AppointmentEvents();
