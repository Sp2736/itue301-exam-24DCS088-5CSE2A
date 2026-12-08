/**
 * AdminA04Tests — Doctor CRUD, user linking rules, delete guard, and ownership checks
 * Owner: A04 | Used by: npm test
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a04';

const { jwtSecret } = require('../config');
const app = require('../app');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

const store = { doctors: [], users: [], appointments: [] };

describe('A04 Doctor Management & Linking', () => {
  let server;
  let baseUrl;
  let adminToken;
  let doc1Id;
  let doc2Id;
  let patientUserId;
  const orig = {
    dFind: Doctor.find,
    dFindById: Doctor.findById,
    dFindOne: Doctor.findOne,
    dDeleteOne: Doctor.deleteOne,
    uFindById: User.findById,
    aFindOne: Appointment.findOne,
  };

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    Doctor.find = () => ({ sort: () => ({ populate: () => ({ lean: async () => store.doctors }) }) });
    Doctor.findById = (id) => {
      const doc = store.doctors.find((d) => String(d._id) === String(id)) || null;
      const wrap = doc ? { ...doc, async save() { Object.assign(doc, this); return doc; } } : null;
      const p = Promise.resolve(wrap);
      p.lean = async () => (doc ? { ...doc } : null);
      return p;
    };
    Doctor.findOne = (q) => ({
      lean: async () => store.doctors.find((d) => {
        if (q._id && q._id.$ne && String(d._id) === String(q._id.$ne)) return false;
        return String(d.userId) === String(q.userId);
      }) || null,
    });
    Doctor.deleteOne = async (q) => { store.doctors = store.doctors.filter((d) => String(d._id) !== String(q._id)); };
    User.findById = (id) => ({
      lean: async () => store.users.find((u) => String(u._id) === String(id)) || null,
    });
    Appointment.findOne = (q) => ({
      lean: async () => store.appointments.find((a) => String(a.doctorId) === String(q.doctorId) && q.status.$in.includes(a.status)) || null,
    });
  });

  beforeEach(() => {
    adminToken = jwt.sign({ id: 'adm1', role: 'admin' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    doc1Id = new mongoose.Types.ObjectId().toString();
    doc2Id = new mongoose.Types.ObjectId().toString();
    patientUserId = new mongoose.Types.ObjectId().toString();
    const dUser1 = new mongoose.Types.ObjectId().toString();
    const dUser2 = new mongoose.Types.ObjectId().toString();
    store.users = [
      { _id: dUser1, name: 'DocUser1', role: 'doctor', isActive: true },
      { _id: dUser2, name: 'DocUser2', role: 'doctor', isActive: true },
      { _id: patientUserId, name: 'Pat', role: 'patient', isActive: true },
    ];
    store.doctors = [
      { _id: new mongoose.Types.ObjectId().toString(), name: 'Dr. Linked', specialization: 'Cardio', consultationFee: 1000, isAvailable: true, userId: dUser1 },
      { _id: new mongoose.Types.ObjectId().toString(), name: 'Dr. Open', specialization: 'General', consultationFee: 500, isAvailable: true },
    ];
    store.appointments = [
      { _id: new mongoose.Types.ObjectId().toString(), doctorId: store.doctors[0]._id, status: 'booked' },
    ];
    doc1Id = dUser1;
    doc2Id = dUser2;
  });

  after(async () => {
    Doctor.find = orig.dFind;
    Doctor.findById = orig.dFindById;
    Doctor.findOne = orig.dFindOne;
    Doctor.deleteOne = orig.dDeleteOne;
    User.findById = orig.uFindById;
    Appointment.findOne = orig.aFindOne;
    await new Promise((r) => server.close(r));
  });

  it('validates linking rules, delete guard, and linked-vs-unlinked ownership', async () => {
    // Linking a patient user returns 400
    const badLink = await fetch(`${baseUrl}/api/v1/admin/doctors/${store.doctors[1]._id}/link-user`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ userId: patientUserId }),
    });
    assert.equal(badLink.status, 400);

    // Linking an already-linked user returns 409
    const dupLink = await fetch(`${baseUrl}/api/v1/admin/doctors/${store.doctors[1]._id}/link-user`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ userId: doc1Id }),
    });
    assert.equal(dupLink.status, 409);

    // Deleting doctor with open booked appointment returns 409
    const delOpen = await fetch(`${baseUrl}/api/v1/admin/doctors/${store.doctors[0]._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delOpen.status, 409);

    // Linked doctor rejects different doctor user (403), while unlinked doctor accepts any doctor user (200)
    const tokDoc2 = jwt.sign({ id: doc2Id, role: 'doctor' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    const forbidToggle = await fetch(`${baseUrl}/api/v1/doctors/${store.doctors[0]._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokDoc2}` },
    });
    assert.equal(forbidToggle.status, 403);

    const openToggle = await fetch(`${baseUrl}/api/v1/doctors/${store.doctors[1]._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokDoc2}` },
    });
    assert.equal(openToggle.status, 200);
  });
});
