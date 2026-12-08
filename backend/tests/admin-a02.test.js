/**
 * AdminA02Tests — Refresh token rotation, reuse revocation, password reset, and rate limits
 * Owner: A02 | Used by: npm test
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a02';

const app = require('../app');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const PasswordReset = require('../models/PasswordReset');
const Notification = require('../models/Notification');

const store = { users: [], refreshTokens: [], resets: [], notifications: [] };

describe('A02 Sessions: Refresh Tokens and Password Reset', () => {
  let server;
  let baseUrl;
  const orig = {
    uFindOne: User.findOne,
    uFindById: User.findById,
    rtCreate: RefreshToken.create,
    rtFindOne: RefreshToken.findOne,
    rtUpdateMany: RefreshToken.updateMany,
    rtUpdateOne: RefreshToken.updateOne,
    prCreate: PasswordReset.create,
    prFindOne: PasswordReset.findOne,
    nCreate: Notification.create,
  };

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    User.findOne = (q) => {
      const match = () => store.users.find((u) => u.email === q.email) || null;
      const doc = match();
      const wrap = doc ? { ...doc, async save() { Object.assign(doc, this); return doc; } } : null;
      const p = Promise.resolve(wrap);
      p.select = async () => wrap;
      return p;
    };
    User.findById = async (id) => {
      const doc = store.users.find((u) => String(u._id) === String(id));
      return doc ? { ...doc, async save() { Object.assign(doc, this); return doc; } } : null;
    };

    RefreshToken.create = async (d) => {
      const doc = { _id: new mongoose.Types.ObjectId().toString(), revokedAt: null, ...d };
      store.refreshTokens.push(doc);
      return doc;
    };
    RefreshToken.findOne = async (q) => {
      const doc = store.refreshTokens.find((t) => t.tokenHash === q.tokenHash);
      return doc ? { ...doc, async save() { Object.assign(doc, this); return doc; } } : null;
    };
    RefreshToken.updateMany = async (q, u) => {
      for (const t of store.refreshTokens) {
        if (String(t.userId) === String(q.userId) && t.revokedAt === null) t.revokedAt = u.revokedAt;
      }
    };
    RefreshToken.updateOne = async (q, u) => {
      const t = store.refreshTokens.find((x) => x.tokenHash === q.tokenHash && x.revokedAt === null);
      if (t) t.revokedAt = u.revokedAt;
    };

    PasswordReset.create = async (d) => {
      const doc = { _id: new mongoose.Types.ObjectId().toString(), usedAt: null, ...d };
      store.resets.push(doc);
      return doc;
    };
    PasswordReset.findOne = async (q) => {
      const doc = store.resets.find((r) => r.tokenHash === q.tokenHash);
      return doc ? { ...doc, async save() { Object.assign(doc, this); return doc; } } : null;
    };
    Notification.create = async (d) => {
      store.notifications.push(d);
      return d;
    };
  });

  beforeEach(async () => {
    store.users = [{
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Session User',
      email: 'session@test.com',
      password: await bcrypt.hash('OldPass123', 4),
      role: 'patient',
      isActive: true,
    }];
    store.refreshTokens = [];
    store.resets = [];
    store.notifications = [];
  });

  after(async () => {
    User.findOne = orig.uFindOne;
    User.findById = orig.uFindById;
    RefreshToken.create = orig.rtCreate;
    RefreshToken.findOne = orig.rtFindOne;
    RefreshToken.updateMany = orig.rtUpdateMany;
    RefreshToken.updateOne = orig.rtUpdateOne;
    PasswordReset.create = orig.prCreate;
    PasswordReset.findOne = orig.prFindOne;
    Notification.create = orig.nCreate;
    await new Promise((r) => server.close(r));
  });

  it('rotates refresh tokens, revokes family on reuse, and handles forgot/reset password', async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'session@test.com', password: 'OldPass123' }),
    }).then((r) => r.json());
    assert.ok(loginRes.token && loginRes.refreshToken);

    // Rotate once
    const rot1 = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: loginRes.refreshToken }),
    }).then((r) => r.json());
    assert.ok(rot1.token && rot1.refreshToken);
    assert.notEqual(rot1.refreshToken, loginRes.refreshToken);

    // Reuse old refresh token -> 401 and family revoked
    const reuse = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: loginRes.refreshToken }),
    });
    assert.equal(reuse.status, 401);
    assert.ok(store.refreshTokens.every((t) => t.revokedAt !== null));

    // Forgot password returns identical generic 200 message for unknown vs known email
    const unk = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@test.com' }),
    }).then((r) => r.json());
    const known = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'session@test.com' }),
    }).then((r) => r.json());
    assert.equal(unk.message, known.message);
    assert.ok(known.resetLink);

    // Confirm password reset (single use)
    const rawReset = known.resetLink.split('/').pop();
    const rst1 = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawReset, newPassword: 'NewPassword123' }),
    });
    assert.equal(rst1.status, 200);

    const rst2 = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawReset, newPassword: 'NewPassword456' }),
    });
    assert.equal(rst2.status, 400);
  });

  it('rate limits /forgot-password with 429 on 6th call in 1 minute', async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const r = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@test.com' }),
      });
      statuses.push(r.status);
    }
    assert.equal(statuses[5], 429);
  });
});
