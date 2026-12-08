/**
 * UnitTests — White-box tests for middleware, services, cache, and events
 * Owner: M01-M06 | Used by: npm test
 */
const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-unit-tests';

const { jwtSecret } = require('../config');
const { cache, DOCTORS_CACHE_KEY } = require('../config/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const { notFound, errorHandler } = require('../middleware/errorHandler');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const doctorService = require('../services/doctorService');
const appointmentService = require('../services/appointmentService');
const appointmentEvents = require('../events/appointmentEvents');
const { handleAppointmentBooked } = require('../listeners/reminderListener');

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
    setHeader(k, v) { this.headers[k] = v; },
  };
  return res;
}

describe('validateAppointment middleware', () => {
  const validId = new mongoose.Types.ObjectId().toString();
  const futureDate = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);

  it('normalizes valid date to UTC midnight and calls next', () => {
    const req = { body: { doctorId: validId, date: futureDate, timeSlot: '10:00', visitType: 'video' } };
    const res = mockRes();
    let called = false;
    validateAppointment(req, res, () => { called = true; });
    assert.equal(called, true);
    assert.ok(req.body.date instanceof Date);
    assert.equal(req.body.date.getUTCHours(), 0);
  });

  it('rejects past dates, invalid calendar dates, bad ObjectId, bad slot, and NoSQL objects with 400', () => {
    const cases = [
      { doctorId: 'not-an-id', date: futureDate, timeSlot: '10:00' },
      { doctorId: validId, date: '2020-01-01', timeSlot: '10:00' },
      { doctorId: validId, date: '2026-02-31', timeSlot: '10:00' },
      { doctorId: validId, date: futureDate, timeSlot: '14:00' },
      { doctorId: validId, date: futureDate, timeSlot: '10:00', visitType: 'home' },
      { doctorId: { $ne: null }, date: { $gt: '' }, timeSlot: '10:00' },
    ];
    for (const body of cases) {
      const res = mockRes();
      let called = false;
      validateAppointment({ body }, res, () => { called = true; });
      assert.equal(called, false);
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
      assert.ok(Array.isArray(res.body.messages) && res.body.messages.length > 0);
    }
  });
});

describe('authGuard and authorize middleware', () => {
  it('blocks missing, alg:none, and tampered tokens with 401', () => {
    const noneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const nonePayload = Buffer.from(JSON.stringify({ id: '123', role: 'doctor' })).toString('base64url');
    const algNoneToken = `${noneHeader}.${nonePayload}.`;

    for (const auth of ['', 'Basic abc', `Bearer ${algNoneToken}`, 'Bearer invalid.jwt.token']) {
      const res = mockRes();
      let called = false;
      authGuard({ headers: { authorization: auth } }, res, () => { called = true; });
      assert.equal(called, false);
      assert.equal(res.statusCode, 401);
    }
  });

  it('accepts valid HS256 token and enforces role in authorize', () => {
    const token = jwt.sign({ id: 'u1', role: 'patient' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();
    let called = false;
    authGuard(req, res, () => { called = true; });
    assert.equal(called, true);
    assert.deepEqual(req.user, { id: 'u1', role: 'patient' });

    const res403 = mockRes();
    let docCalled = false;
    authorize('doctor')(req, res403, () => { docCalled = true; });
    assert.equal(docCalled, false);
    assert.equal(res403.statusCode, 403);
  });
});

describe('errorHandler middleware', () => {
  it('maps ValidationError, 11000, CastError, and hides 500 stack traces', () => {
    const r1 = mockRes();
    errorHandler({ name: 'ValidationError', errors: { email: { message: 'email required' } } }, { id: '1' }, r1, () => {});
    assert.equal(r1.statusCode, 400);
    assert.deepEqual(r1.body.messages, ['email required']);

    const r2 = mockRes();
    errorHandler({ code: 11000 }, { id: '2' }, r2, () => {});
    assert.equal(r2.statusCode, 409);

    const r2b = mockRes();
    errorHandler({ code: 11000, keyPattern: { timeSlot: 1 } }, { id: '2b' }, r2b, () => {});
    assert.equal(r2b.statusCode, 409);
    assert.equal(r2b.body.message, 'Slot already booked');

    const r3 = mockRes();
    errorHandler({ name: 'CastError' }, { id: '3' }, r3, () => {});
    assert.equal(r3.statusCode, 400);

    const r4 = mockRes();
    errorHandler(new Error('secret db detail'), { id: '4' }, r4, () => {});
    assert.equal(r4.statusCode, 500);
    assert.equal(r4.body.message, 'Internal server error');
    assert.equal(r4.body.stack, undefined);

    const r5 = mockRes();
    notFound({}, r5);
    assert.equal(r5.statusCode, 404);
  });
});

describe('doctorService caching and toggle', () => {
  const origFind = Doctor.find;
  const origFindById = Doctor.findById;

  beforeEach(() => { cache.del(DOCTORS_CACHE_KEY); });
  afterEach(() => {
    Doctor.find = origFind;
    Doctor.findById = origFindById;
    cache.del(DOCTORS_CACHE_KEY);
  });

  it('returns MISS on first call, HIT on second, and invalidates on toggle', async () => {
    const docId = new mongoose.Types.ObjectId().toString();
    let dbCalls = 0;
    Doctor.find = () => ({
      sort: () => ({
        lean: async () => {
          dbCalls++;
          return [{ _id: docId, name: 'Dr. Test', isAvailable: true }];
        },
      }),
    });

    const first = await doctorService.list();
    assert.equal(first.cacheStatus, 'MISS');
    assert.equal(dbCalls, 1);

    const second = await doctorService.list();
    assert.equal(second.cacheStatus, 'HIT');
    assert.equal(dbCalls, 1);

    Doctor.findById = async () => ({
      _id: docId,
      isAvailable: true,
      async save() { return this; },
    });
    const updated = await doctorService.toggle(docId);
    assert.equal(updated.isAvailable, false);
    assert.equal(cache.get(DOCTORS_CACHE_KEY), undefined);
  });
});

describe('appointmentService booking, cancel, status flow, and events', () => {
  const origDocFindById = Doctor.findById;
  const origApptFindOne = Appointment.findOne;
  const origApptCreate = Appointment.create;
  const origApptFindById = Appointment.findById;

  afterEach(() => {
    Doctor.findById = origDocFindById;
    Appointment.findOne = origApptFindOne;
    Appointment.create = origApptCreate;
    Appointment.findById = origApptFindById;
    appointmentEvents.removeAllListeners('appointment-booked');
  });

  it('computes 80% fee for video, ignores client fee, and emits appointment-booked', async () => {
    const docId = new mongoose.Types.ObjectId().toString();
    const patientId = new mongoose.Types.ObjectId().toString();
    Doctor.findById = () => ({ lean: async () => ({ _id: docId, name: 'Dr. Asha', consultationFee: 500, isAvailable: true }) });
    Appointment.findOne = () => ({ lean: async () => null });
    Appointment.create = async (doc) => ({ _id: 'a1', ...doc, status: 'booked' });

    let emitted = null;
    appointmentEvents.once('appointment-booked', (payload) => { emitted = payload; });

    const created = await appointmentService.book(patientId, {
      doctorId: docId,
      date: new Date('2026-12-20T00:00:00.000Z'),
      timeSlot: '10:00',
      visitType: 'video',
      fee: 1, // should be ignored
    });

    assert.equal(created.fee, 400);
    assert.ok(created.appointmentNo.startsWith('MS'));
    assert.equal(emitted.appointmentNo, created.appointmentNo);
    assert.equal(emitted.doctorName, 'Dr. Asha');
  });

  it('enforces 409 clash, 403 cancel ownership, and forward-only status', async () => {
    const docId = new mongoose.Types.ObjectId().toString();
    Doctor.findById = () => ({ lean: async () => ({ _id: docId, consultationFee: 500, isAvailable: true }) });
    Appointment.findOne = () => ({ lean: async () => ({ _id: 'existing' }) });

    await assert.rejects(
      () => appointmentService.book('p1', { doctorId: docId, date: new Date(), timeSlot: '09:00' }),
      (err) => err.status === 409
    );

    const apptId = new mongoose.Types.ObjectId().toString();
    Appointment.findById = async () => ({ _id: apptId, patientId: 'owner-1', status: 'booked' });
    await assert.rejects(
      () => appointmentService.cancel(apptId, { id: 'other-2', role: 'patient' }),
      (err) => err.status === 403
    );

    const stateful = { _id: apptId, status: 'booked', async save() { return this; } };
    Appointment.findById = async () => stateful;
    assert.equal((await appointmentService.advance(apptId)).status, 'checked-in');
    assert.equal((await appointmentService.advance(apptId)).status, 'in-consultation');
    assert.equal((await appointmentService.advance(apptId)).status, 'completed');
    await assert.rejects(() => appointmentService.advance(apptId), (err) => err.status === 400);
  });

  it('reminderListener handles malformed payloads without throwing', () => {
    assert.doesNotThrow(() => handleAppointmentBooked(null));
    assert.doesNotThrow(() => handleAppointmentBooked({ appointmentNo: 'MS1', doctorName: 'Dr. X', timeSlot: '09:00' }));
  });
});
