/**
 * AdminA03Tests — Admin user CRUD, self/last-admin guards, and linked-doctor role guard
 * Owner: A03 | Used by: npm test
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a03';

const { jwtSecret } = require('../config');
const app = require('../app');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const RefreshToken = require('../models/RefreshToken');

const store = { users: [], doctors: [] };

describe('A03 User Management', () => {
  let server;
  let baseUrl;
  let adminToken;
  let adminId;
  const orig = {
    uFind: User.find,
    uCount: User.countDocuments,
    uFindById: User.findById,
    uCreate: User.create,
    dFindOne: Doctor.findOne,
    rtUpdateMany: RefreshToken.updateMany,
  };

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    User.find = () => ({ sort: () => ({ skip: () => ({ limit: () => ({ lean: async () => store.users }) }) }) });
    User.countDocuments = async (q = {}) => {
      if (q.role === 'admin') return store.users.filter((u) => u.role === 'admin' && u.isActive !== false).length;
      return store.users.length;
    };
    User.findById = async (id) => {
      const doc = store.users.find((u) => String(u._id) === String(id));
      return doc ? { ...doc, async save() { Object.assign(doc, this); return doc; } } : null;
    };
    User.create = async (d) => {
      if (store.users.some((u) => u.email === d.email.toLowerCase())) { const e = new Error('dup'); e.code = 11000; throw e; }
      const doc = { _id: new mongoose.Types.ObjectId().toString(), ...d };
      store.users.push(doc);
      return doc;
    };
    Doctor.findOne = (q) => ({
      lean: async () => store.doctors.find((d) => String(d.userId) === String(q.userId)) || null,
    });
    RefreshToken.updateMany = async () => {};
  });

  beforeEach(() => {
    adminId = new mongoose.Types.ObjectId().toString();
    adminToken = jwt.sign({ id: adminId, role: 'admin' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    store.users = [
      { _id: adminId, name: 'Admin', email: 'admin@test.com', role: 'admin', isActive: true },
    ];
    store.doctors = [];
  });

  after(async () => {
    User.find = orig.uFind;
    User.countDocuments = orig.uCount;
    User.findById = orig.uFindById;
    User.create = orig.uCreate;
    Doctor.findOne = orig.dFindOne;
    RefreshToken.updateMany = orig.rtUpdateMany;
    await new Promise((r) => server.close(r));
  });

  it('blocks self-deactivation, protects last admin, blocks linked-doctor demotion, and enforces unique email', async () => {
    const selfOff = await fetch(`${baseUrl}/api/v1/admin/users/${adminId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(selfOff.status, 409);

    const otherAdminId = new mongoose.Types.ObjectId().toString();
    const otherAdminTok = jwt.sign({ id: otherAdminId, role: 'admin' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    const lastAdmin = await fetch(`${baseUrl}/api/v1/admin/users/${adminId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${otherAdminTok}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(lastAdmin.status, 409);

    const docUser = await fetch(`${baseUrl}/api/v1/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Doc', email: 'docu@test.com', phone: '9876543210', password: 'Password123', role: 'doctor' }),
    }).then((r) => r.json());
    store.doctors.push({ _id: 'd1', userId: docUser.data._id });

    const roleChange = await fetch(`${baseUrl}/api/v1/admin/users/${docUser.data._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ role: 'patient' }),
    });
    assert.equal(roleChange.status, 409);

    const dup = await fetch(`${baseUrl}/api/v1/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Doc2', email: 'docu@test.com', phone: '9876543211', password: 'Password123', role: 'doctor' }),
    });
    assert.equal(dup.status, 409);
  });
});
