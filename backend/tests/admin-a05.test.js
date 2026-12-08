/**
 * AdminA05Tests — Search, pagination clamping, reschedule rules, slotLock unset, and parallel booking
 * Owner: A05 | Used by: npm test
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a05';

const { jwtSecret } = require('../config');
const app = require('../app');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const store = { appointments: [], doctors: [], users: [] };

describe('A05 Appointments: Search, Pagination, Reschedule, SlotLock', () => {
  let server;
  let baseUrl;
  let adminTok;
  let patTok;
  let patId;
  let docId;
  const orig = {
    aFind: Appointment.find,
    aCount: Appointment.countDocuments,
    aFindById: Appointment.findById,
    aFindOne: Appointment.findOne,
    aCreate: Appointment.create,
    dFindById: Doctor.findById,
    uFind: User.find,
  };

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    User.find = () => ({ select: () => ({ limit: () => ({ lean: async () => store.users }) }) });
    Doctor.findById = (id) => {
      const d = store.doctors.find((x) => String(x._id) === String(id)) || null;
      const p = Promise.resolve(d);
      p.lean = async () => (d ? { ...d } : null);
      return p;
    };
    Appointment.findOne = (q) => ({
      lean: async () => store.appointments.find((a) => {
        if (q._id && q._id.$ne && String(a._id) === String(q._id.$ne)) return false;
        if (q.status && q.status.$ne && a.status === q.status.$ne) return false;
        return String(a.doctorId) === String(q.doctorId)
          && new Date(a.date).getTime() === new Date(q.date).getTime()
          && a.timeSlot === q.timeSlot;
      }) || null,
    });
    Appointment.create = async (d) => {
      if (d.slotLock && store.appointments.some((a) => a.slotLock === d.slotLock)) {
        const err = new Error('dup slotLock');
        err.code = 11000;
        err.keyPattern = { slotLock: 1 };
        throw err;
      }
      const doc = { _id: new mongoose.Types.ObjectId().toString(), status: 'booked', ...d };
      store.appointments.push(doc);
      return doc;
    };
    Appointment.findById = async (id) => {
      const doc = store.appointments.find((a) => String(a._id) === String(id));
      if (!doc) return null;
      return {
        ...doc,
        async save() { Object.assign(doc, this); return doc; },
        async populate() { return { ...doc }; },
      };
    };
    Appointment.find = (filter = {}) => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            populate: () => ({
              populate: () => ({
                lean: async () => store.appointments.filter((a) => {
                  if (!filter.$or) return true;
                  return filter.$or.some((cond) => (cond.appointmentNo ? cond.appointmentNo.test(a.appointmentNo) : false));
                }),
              }),
            }),
          }),
        }),
      }),
    });
    Appointment.countDocuments = async () => store.appointments.length;
  });

  beforeEach(() => {
    patId = new mongoose.Types.ObjectId().toString();
    docId = new mongoose.Types.ObjectId().toString();
    adminTok = jwt.sign({ id: 'adm', role: 'admin' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    patTok = jwt.sign({ id: patId, role: 'patient' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    store.users = [{ _id: patId, name: 'Aarav', email: 'aarav@test.com' }];
    store.doctors = [{ _id: docId, name: 'Dr. Shah', consultationFee: 1000, isAvailable: true }];
    store.appointments = [];
  });

  after(async () => {
    Appointment.find = orig.aFind;
    Appointment.countDocuments = orig.aCount;
    Appointment.findById = orig.aFindById;
    Appointment.findOne = orig.aFindOne;
    Appointment.create = orig.aCreate;
    Doctor.findById = orig.dFindById;
    User.find = orig.uFind;
    await new Promise((r) => server.close(r));
  });

  it('clamps limit=500 to 50, searches by appointmentNo prefix, enforces reschedule rules and slotLock race', async () => {
    const d1 = new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);
    const d2 = new Date(Date.now() + 86400000 * 6).toISOString().slice(0, 10);

    // Two parallel bookings for same slot -> 201 and 409 via slotLock
    const [b1, b2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
        body: JSON.stringify({ doctorId: docId, date: d1, timeSlot: '09:00', visitType: 'in-person' }),
      }),
      fetch(`${baseUrl}/api/v1/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
        body: JSON.stringify({ doctorId: docId, date: d1, timeSlot: '09:00', visitType: 'in-person' }),
      }),
    ]);
    assert.deepEqual([b1.status, b2.status].sort(), [201, 409]);

    const first = store.appointments[0];
    assert.ok(first.slotLock.endsWith('|09:00'));

    // Search + limit=500 clamps to 50
    const listRes = await fetch(`${baseUrl}/api/v1/admin/appointments?limit=500&q=${first.appointmentNo.slice(0, 6)}`, {
      headers: { Authorization: `Bearer ${adminTok}` },
    }).then((r) => r.json());
    assert.equal(listRes.limit, 50);
    assert.equal(listRes.data.length, 1);

    // Reschedule to d2 10:00 succeeds, then cancel unsets slotLock and allows rebook
    const resched = await fetch(`${baseUrl}/api/v1/appointments/${first._id}/reschedule`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
      body: JSON.stringify({ date: d2, timeSlot: '10:00' }),
    });
    assert.equal(resched.status, 200);
    assert.ok(store.appointments[0].slotLock.endsWith('|10:00'));

    const canc = await fetch(`${baseUrl}/api/v1/appointments/${first._id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${patTok}` },
    });
    assert.equal(canc.status, 200);
    assert.equal(store.appointments[0].slotLock, undefined);

    // Reschedule non-booked returns 400
    const badResched = await fetch(`${baseUrl}/api/v1/appointments/${first._id}/reschedule`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
      body: JSON.stringify({ date: d2, timeSlot: '10:30' }),
    });
    assert.equal(badResched.status, 400);

    // Rebooking the cancelled slot succeeds (201)
    const rebook = await fetch(`${baseUrl}/api/v1/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patTok}` },
      body: JSON.stringify({ doctorId: docId, date: d2, timeSlot: '10:00', visitType: 'video' }),
    });
    assert.equal(rebook.status, 201);
  });
});
