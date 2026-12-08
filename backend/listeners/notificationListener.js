/**
 * NotificationListener — Creates stored in-app/SMS notifications and enqueues SMS jobs
 * Owner: A06 | Used by: server.js
 */
const appointmentEvents = require('../events/appointmentEvents');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const smsProvider = require('../services/dummy/smsProvider');
const jobQueue = require('../queue/jobQueue');

async function queueSms({ userId, type, title, body, to, meta }) {
  const notif = await Notification.create({
    userId,
    channel: 'sms',
    type,
    title,
    body,
    to: smsProvider.maskPhone(to),
    status: 'queued',
    attempts: 0,
    meta,
  });

  jobQueue.enqueue(
    `sms:${type}`,
    { notifId: notif._id, to, body },
    async (/** @type {any} */ payload, attempt) => {
      await Notification.updateOne({ _id: payload.notifId }, { $set: { attempts: attempt } });
      await smsProvider.send({ to: payload.to, message: payload.body });
      await Notification.updateOne(
        { _id: payload.notifId },
        { $set: { status: 'sent', attempts: attempt, sentAt: new Date() } }
      );
    },
    {
      onExhausted: async (/** @type {any} */ payload, err, attempts) => {
        await Notification.updateOne(
          { _id: payload.notifId },
          { $set: { status: 'failed', attempts, 'meta.error': err.message } }
        );
      },
    }
  );
}

async function createInApp({ userId, type, title, body, meta }) {
  if (!userId) return;
  await Notification.create({
    userId,
    channel: 'in-app',
    type,
    title,
    body,
    status: 'sent',
    attempts: 1,
    sentAt: new Date(),
    meta,
  });
}

async function handleAppointmentEvent(type, payload, opts = {}) {
  try {
    const { patientId, doctorId, appointmentNo, timeSlot, status } = payload || {};
    const titleMap = {
      'appointment-booked': `Booked ${appointmentNo}`,
      'appointment-cancelled': `Cancelled ${appointmentNo}`,
      'appointment-rescheduled': `Rescheduled ${appointmentNo}`,
      'appointment-status-changed': `Status ${status || ''} (${appointmentNo})`.trim(),
      'payment-paid': `Payment received (${appointmentNo})`,
      'payment-refunded': `Refund issued (${appointmentNo})`,
    };
    const title = titleMap[type] || type;
    const body = `${title}${timeSlot ? ` at ${timeSlot}` : ''}`;

    await createInApp({ userId: patientId, type, title, body, meta: payload });

    if (opts.sms && patientId) {
      const patient = await User.findById(patientId).select('phone').lean();
      if (patient && patient.phone) {
        await queueSms({ userId: patientId, type, title, body, to: patient.phone, meta: payload });
      }
    }

    if (opts.notifyDoctor && doctorId) {
      const doc = await Doctor.findById(doctorId).select('userId').lean();
      if (doc && doc.userId) {
        await createInApp({ userId: doc.userId, type, title, body, meta: payload });
      }
    }
  } catch (err) {
    console.error(`[NOTIF-LISTENER] ${type} failed:`, err.message);
  }
}

appointmentEvents.on('appointment-booked', (p) => handleAppointmentEvent('appointment-booked', p, { sms: true, notifyDoctor: true }));
appointmentEvents.on('appointment-cancelled', (p) => handleAppointmentEvent('appointment-cancelled', p, { sms: true }));
appointmentEvents.on('appointment-rescheduled', (p) => handleAppointmentEvent('appointment-rescheduled', p, { sms: true, notifyDoctor: true }));
appointmentEvents.on('appointment-status-changed', (p) => handleAppointmentEvent('appointment-status-changed', p, {}));
appointmentEvents.on('payment-paid', (p) => handleAppointmentEvent('payment-paid', p, {}));
appointmentEvents.on('payment-refunded', (p) => handleAppointmentEvent('payment-refunded', p, { sms: true }));

module.exports = { handleAppointmentEvent, queueSms };
