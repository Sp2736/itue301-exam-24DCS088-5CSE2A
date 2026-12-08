/**
 * IntegrationSecurityTests — Black-box HTTP, contract, cache, events, and security tests
 * Owner: M01-M06 | Used by: npm test
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-integration';

const app = require('../app');
const { cache, DOCTORS_CACHE_KEY } = require('../config/cache');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const RefreshToken = require('../models/RefreshToken');
require('../listeners/reminderListener');

let server;
let baseUrl;

// In-memory store backing Mongoose model stubs for deterministic HTTP tests
const store = { users: [], doctors: [], appointments: [] };

function matchQuery(doc, query = {}) {
  return Object.entries(query).every(([k, v]) => {
    if (v && typeof v === 'object' && '$ne' in v) return String(doc[k]) !== String(v.$ne);
    if (v instanceof Date && doc[k] instanceof Date) return v.getTime() === doc[k].getTime();
    return String(doc[k]) === String(v);
  });
}

async function req(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, json };
}

describe('HTTP Integration, Contract & Security Suite', () => {
  const origUserCreate = User.create;
  const origUserFindOne = User.findOne;
  const origDocFind = Doctor.find;
  const origDocFindById = Doctor.findById;
  const origApptFindOne = Appointment.findOne;
  const origApptCreate = Appointment.create;
  const origApptFind = Appointment.find;
  const origApptFindById = Appointment.findById;
  const origRefreshCreate = RefreshToken.create;

  let doctorId;
  let doctorEmail = 'doctor@medislot.test';

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    User.create = async (data) => {
      if (store.users.some((u) => u.email === data.email.toLowerCase())) {
        const err = new Error('dup'); err.code = 11000; throw err;
      }
      const doc = { _id: new mongoose.Types.ObjectId().toString(), ...data, email: data.email.toLowerCase() };
      store.users.push(doc);
      return doc;
    };
    User.findOne = (q) => ({
      select: async () => store.users.find((u) => matchQuery(u, q)) || null,
    });

    Doctor.find = () => ({
      sort: () => ({ lean: async () => store.doctors.map((d) => ({ ...d })) }),
    });
    Doctor.findById = (id) => {
      const found = store.doctors.find((d) => String(d._id) === String(id)) || null;
      const withSave = found ? { ...found, async save() { Object.assign(found, this); return found; } } : null;
      const p = Promise.resolve(withSave);
      p.lean = async () => (found ? { ...found } : null);
      return p;
    };

    Appointment.findOne = (q) => ({
      lean: async () => store.appointments.find((a) => matchQuery(a, q)) || null,
    });
    Appointment.create = async (data) => {
      const doc = { _id: new mongoose.Types.ObjectId().toString(), status: 'booked', createdAt: new Date(), updatedAt: new Date(), ...data };
      store.appointments.push(doc);
      return doc;
    };
    Appointment.find = (q) => ({
      sort: () => ({
        populate: () => ({
          lean: async () => store.appointments
            .filter((a) => matchQuery(a, q))
            .map((a) => {
              const d = store.doctors.find((x) => String(x._id) === String(a.doctorId));
              return { ...a, doctorId: d ? { _id: d._id, name: d.name, specialization: d.specialization } : a.doctorId };
            }),
        }),
      }),
    });
    Appointment.findById = async (id) => {
      const found = store.appointments.find((a) => String(a._id) === String(id));
      if (!found) return null;
      return {
        ...found,
        async save() { Object.assign(found, this); return found; },
        async populate() {
          const d = store.doctors.find((x) => String(x._id) === String(found.doctorId));
          return { ...found, doctorId: d ? { _id: d._id, name: d.name, specialization: d.specialization } : found.doctorId };
        },
      };
    };
    RefreshToken.create = async (d) => ({ _id: 'rt1', ...d });
  });

  beforeEach(async () => {
    cache.del(DOCTORS_CACHE_KEY);
    store.users = [{
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Seed Doctor',
      email: doctorEmail,
      password: await bcrypt.hash('DoctorPass123', 4),
      role: 'doctor',
    }];
    doctorId = new mongoose.Types.ObjectId().toString();
    store.doctors = [{ _id: doctorId, name: 'Dr. Asha', specialization: 'General', consultationFee: 500, isAvailable: true }];
    store.appointments = [];
  });

  after(async () => {
    User.create = origUserCreate;
    User.findOne = origUserFindOne;
    Doctor.find = origDocFind;
    Doctor.findById = origDocFindById;
    Appointment.findOne = origApptFindOne;
    Appointment.create = origApptCreate;
    Appointment.find = origApptFind;
    Appointment.findById = origApptFindById;
    RefreshToken.create = origRefreshCreate;
    await new Promise((resolve) => server.close(resolve));
  });

  it('serves /health with security headers and hides /.env', async () => {
    const h = await req('/health');
    assert.equal(h.status, 200);
    assert.equal(h.json.status, 'ok');
    assert.equal(h.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(h.headers.get('x-frame-options'), 'DENY');
    assert.equal(h.headers.get('content-security-policy'), "default-src 'none'; frame-ancestors 'none'");
    assert.equal(h.headers.get('x-powered-by'), null);
    assert.ok(h.headers.get('x-request-id'));

    const badJson = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid json',
    });
    assert.equal(badJson.status, 400);

    const envRes = await req('/.env');
    assert.equal(envRes.status, 404);
  });

  it('blocks mass assignment on register, rejects NoSQL login injection, and returns top-level token+user', async () => {
    const reg = await req('/api/v1/auth/register', {
      method: 'POST',
      body: { name: 'Alice', email: 'alice@test.com', phone: '9876543210', password: 'password123', role: 'admin' },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.user.role, 'patient');
    assert.ok(reg.json.token);

    const dup = await req('/api/v1/auth/register', {
      method: 'POST',
      body: { name: 'Alice', email: 'alice@test.com', phone: '9876543210', password: 'password123' },
    });
    assert.equal(dup.status, 409);

    const nosql = await req('/api/v1/auth/login', {
      method: 'POST',
      body: { email: { $ne: null }, password: { $ne: null } },
    });
    assert.equal(nosql.status, 401);
  });

  it('caches GET /doctors (MISS -> HIT -> PATCH invalidation -> MISS) and runs full booking/IDOR/status flow', async () => {
    const d1 = await req('/api/v1/doctors');
    assert.equal(d1.status, 200);
    assert.equal(d1.headers.get('x-cache'), 'MISS');

    const d2 = await req('/api/v1/doctors');
    assert.equal(d2.status, 200);
    assert.equal(d2.headers.get('x-cache'), 'HIT');

    const docLogin = await req('/api/v1/auth/login', {
      method: 'POST',
      body: { email: doctorEmail, password: 'DoctorPass123' },
    });
    assert.equal(docLogin.status, 200);
    const docToken = docLogin.json.token;

    const p1Reg = await req('/api/v1/auth/register', {
      method: 'POST',
      body: { name: 'P1', email: 'p1@test.com', phone: '9876543210', password: 'password123' },
    });
    const p2Reg = await req('/api/v1/auth/register', {
      method: 'POST',
      body: { name: 'P2', email: 'p2@test.com', phone: '9876543211', password: 'password123' },
    });
    const p1Token = p1Reg.json.token;
    const p2Token = p2Reg.json.token;

    // Patient cannot toggle doctor availability
    const forbidToggle = await req(`/api/v1/doctors/${doctorId}`, { method: 'PATCH', token: p1Token });
    assert.equal(forbidToggle.status, 403);

    // Doctor toggles availability -> cache invalidated
    const t1 = await req(`/api/v1/doctors/${doctorId}`, { method: 'PATCH', token: docToken });
    assert.equal(t1.status, 200);
    assert.equal(t1.json.data.isAvailable, false);
    const d3 = await req('/api/v1/doctors');
    assert.equal(d3.headers.get('x-cache'), 'MISS');

    // Toggle back to available
    await req(`/api/v1/doctors/${doctorId}`, { method: 'PATCH', token: docToken });

    // Book appointment (responds immediately without waiting 2s for reminder)
    const futureDate = new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);
    const startMs = Date.now();
    const booked = await req('/api/v1/appointments', {
      method: 'POST',
      token: p1Token,
      body: { doctorId, date: futureDate, timeSlot: '10:30', visitType: 'video', fee: 1 },
    });
    const elapsedMs = Date.now() - startMs;
    assert.equal(booked.status, 201);
    assert.equal(booked.json.data.fee, 400);
    assert.ok(elapsedMs < 1500, `Expected non-blocking response, took ${elapsedMs}ms`);
    const apptId = booked.json.data._id;

    // 409 clash on same slot
    const clash = await req('/api/v1/appointments', {
      method: 'POST',
      token: p2Token,
      body: { doctorId, date: futureDate, timeSlot: '10:30', visitType: 'in-person' },
    });
    assert.equal(clash.status, 409);

    // IDOR: P2 cannot cancel P1's appointment
    const idor = await req(`/api/v1/appointments/${apptId}/cancel`, { method: 'PATCH', token: p2Token });
    assert.equal(idor.status, 403);

    // Doctor advances status forward-only
    const s1 = await req(`/api/v1/appointments/${apptId}/status`, { method: 'PATCH', token: docToken });
    assert.equal(s1.status, 200);
    assert.equal(s1.json.data.status, 'checked-in');

    // Cannot cancel once checked-in
    const lateCancel = await req(`/api/v1/appointments/${apptId}/cancel`, { method: 'PATCH', token: p1Token });
    assert.equal(lateCancel.status, 400);
  });
});
