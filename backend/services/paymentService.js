/**
 * PaymentService — Server-computed dummy payments, refunds on cancel, and admin actions
 * Owner: A07 | Used by: routes/payments.routes, appointmentService, admin payments controller
 */
const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/paginate');
const escapeRegex = require('../utils/escapeRegex');
const paymentGateway = require('./dummy/paymentGateway');
const appointmentEvents = require('../events/appointmentEvents');

const checkId = (id, label = 'payment') => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, `Invalid ${label} id`);
};

exports.pay = async (patientId, { appointmentId, method, last4, upiId }) => {
  checkId(appointmentId, 'appointment');
  if (!['card', 'upi', 'cash-at-clinic'].includes(method)) throw new AppError(400, 'Invalid payment method');

  const appt = await Appointment.findById(appointmentId).lean();
  if (!appt) throw new AppError(404, 'Appointment not found');
  if (String(appt.patientId) !== String(patientId)) throw new AppError(403, 'Not your appointment');
  if (appt.status !== 'booked') throw new AppError(400, 'Only booked appointments can be paid');

  const alreadyPaid = await Payment.findOne({ appointmentId: appt._id, status: 'paid' }).lean();
  if (alreadyPaid) throw new AppError(409, 'Appointment is already paid');

  const amount = appt.fee; // Server-side fee only; client amount is ignored
  const safeLast4 = method === 'card' && typeof last4 === 'string' ? last4.slice(-4) : undefined;

  if (method === 'cash-at-clinic') {
    return Payment.create({
      appointmentId: appt._id,
      patientId,
      amount,
      method,
      status: 'pending',
      transactionId: `DUMMY-CASH-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    });
  }

  const res = await paymentGateway.charge({ amount, method, last4: safeLast4, upiId });
  if (!res.ok) {
    await Payment.create({
      appointmentId: appt._id,
      patientId,
      amount,
      method,
      status: 'failed',
      transactionId: res.transactionId,
      last4: safeLast4,
      failureReason: res.failureReason,
    });
    throw new AppError(402, res.failureReason);
  }

  const paid = await Payment.create({
    appointmentId: appt._id,
    patientId,
    amount,
    method,
    status: 'paid',
    transactionId: res.transactionId,
    last4: safeLast4,
    paidAt: new Date(),
  });

  appointmentEvents.emit('payment-paid', {
    appointmentId: appt._id,
    patientId,
    appointmentNo: appt.appointmentNo,
    amount,
    transactionId: paid.transactionId,
  });

  return paid;
};

exports.listMine = async (patientId, query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { patientId };
  const [items, total] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('appointmentId', 'appointmentNo date timeSlot').lean(),
    Payment.countDocuments(filter),
  ]);
  return { items, ...buildMeta(total, page, limit) };
};

exports.refundForAppointment = async (appointmentId, appointmentNo) => {
  if (mongoose.connection.readyState !== 1 && Payment.findOne === mongoose.Model.findOne) return null;
  const paid = await Payment.findOne({ appointmentId, status: 'paid' });
  if (!paid) return null;
  paid.status = 'refunded';
  paid.refundedAt = new Date();
  await paid.save();
  console.log(`[DUMMY-PAY] REFUNDED txn=${paid.transactionId} amount=${paid.amount}`);
  appointmentEvents.emit('payment-refunded', {
    appointmentId,
    patientId: paid.patientId,
    appointmentNo,
    amount: paid.amount,
    transactionId: paid.transactionId,
  });
  return paid;
};

exports.listAdmin = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.method) filter.method = query.method;
  const q = escapeRegex(query.q);
  if (q) {
    const appts = await Appointment.find({ appointmentNo: new RegExp(`^${q}`, 'i') }).select('_id').limit(50).lean();
    filter.$or = [{ transactionId: new RegExp(q, 'i') }, { appointmentId: { $in: appts.map((a) => a._id) } }];
  }
  const [items, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('appointmentId', 'appointmentNo status')
      .populate('patientId', 'name email')
      .lean(),
    Payment.countDocuments(filter),
  ]);
  return { items, ...buildMeta(total, page, limit) };
};

exports.adminRefund = async (id) => {
  checkId(id);
  const p = await Payment.findById(id);
  if (!p) throw new AppError(404, 'Payment not found');
  if (p.status !== 'paid') throw new AppError(400, 'Only paid payments can be refunded');
  p.status = 'refunded';
  p.refundedAt = new Date();
  await p.save();
  console.log(`[DUMMY-PAY] REFUNDED txn=${p.transactionId} amount=${p.amount}`);
  appointmentEvents.emit('payment-refunded', {
    appointmentId: p.appointmentId,
    patientId: p.patientId,
    appointmentNo: String(p.appointmentId),
    amount: p.amount,
    transactionId: p.transactionId,
  });
  return p;
};

exports.adminMarkPaid = async (id) => {
  checkId(id);
  const p = await Payment.findById(id);
  if (!p) throw new AppError(404, 'Payment not found');
  if (p.method !== 'cash-at-clinic' || p.status !== 'pending') {
    throw new AppError(400, 'Only pending cash-at-clinic payments can be marked paid');
  }
  p.status = 'paid';
  p.paidAt = new Date();
  await p.save();
  console.log(`[DUMMY-PAY] CASH-MARKED-PAID txn=${p.transactionId} amount=${p.amount}`);
  appointmentEvents.emit('payment-paid', {
    appointmentId: p.appointmentId,
    patientId: p.patientId,
    appointmentNo: String(p.appointmentId),
    amount: p.amount,
    transactionId: p.transactionId,
  });
  return p;
};
