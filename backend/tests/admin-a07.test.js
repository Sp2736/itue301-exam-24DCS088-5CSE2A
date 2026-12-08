/**
 * AdminA07Tests — Dummy payment charge, 402 decline, 409 duplicate, cancel refund, and server fee
 * Owner: A07 | Used by: npm test
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a07';
process.env.DUMMY_PAYMENT_DELAY_MS = '1';

const { jwtSecret } = require('../config');
const app = require('../app');
const Payment = require('../models/Payment');
const Appointment = require('../models/Appointment');

const store = { payments: [], appointments: [] };

describe('A07 Dummy Payments', () => {
  let server;
  let baseUrl;
  let patTok;
  let patId;
  let apptId;
  const orig = {
    pFindOne: Payment.findOne,
    pCreate: Payment.create,
    aFindById: Appointment.findById,
  };

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    Appointment.findById = (id) => {
      const a = store.appointments.find((x) => String(x._id) === String(id)) || null;
      const wrap = a ? {
        ...a,
        async save() { Object.assign(a, this); return a; },
        async populate() { return { ...a }; },
      } : null;
      const p = Promise.resolve(wrap);
      p.lean = async () => (a ? { ...a } : null);
      return p;
    };
    Payment.findOne = (q) => {
      const found = store.payments.find((p) => String(p.appointmentId) === String(q.appointmentId) && p.status === q.status) || null;
      const wrap = found ? { ...found, async save() { Object.assign(found, this); return found; } } : null;
      const p = Promise.resolve(wrap);
      p.lean = async () => (found ? { ...found } : null);
      return p;
    };
    Payment.create = async (d) => {
      const doc = { _id: new mongoose.Types.ObjectId().toString(), ...d };
      store.payments.push(doc);
      return doc;
    };
  });

  beforeEach(() => {
    patId = new mongoose.Types.ObjectId().toString();
    apptId = new mongoose.Types.ObjectId().toString();
    patTok = jwt.sign({ id: patId, role: 'patient' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    store.appointments = [{
      _id: apptId,
      appointmentNo: 'MS999',
      patientId: patId,
      doctorId: 'd1',
      fee: 1200,
      status: 'booked',
    }];
    store.payments = [];
  });

  after(async () => {
    Payment.findOne = orig.pFindOne;
    Payment.create = orig.pCreate;
    Appointment.findById = orig.aFindById;
    await new Promise((r) => server.close(r));
  });

  it('declines 0002 with 402, pays 4242 with server fee, blocks duplicate with 409, and refunds on cancel', async () => {
    const decline = await fetch(`${baseUrl}/api/v1/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
      body: JSON.stringify({ appointmentId: apptId, method: 'card', last4: '0002', amount: 1 }),
    });
    assert.equal(decline.status, 402);

    const paid = await fetch(`${baseUrl}/api/v1/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
      body: JSON.stringify({ appointmentId: apptId, method: 'card', last4: '4242', amount: 1 }),
    });
    assert.equal(paid.status, 201);
    const paidJson = await paid.json();
    assert.equal(paidJson.data.amount, 1200); // client amount ignored
    assert.equal(paidJson.data.status, 'paid');

    const dup = await fetch(`${baseUrl}/api/v1/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
      body: JSON.stringify({ appointmentId: apptId, method: 'card', last4: '4242' }),
    });
    assert.equal(dup.status, 409);

    const canc = await fetch(`${baseUrl}/api/v1/appointments/${apptId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${patTok}` },
    });
    assert.equal(canc.status, 200);
    assert.equal(store.payments.find((p) => p.status === 'refunded').amount, 1200);
  });
});
