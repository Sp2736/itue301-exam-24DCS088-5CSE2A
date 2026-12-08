/**
 * AdminA06Tests — Notification queue retries/dead-letter and ownership check
 * Owner: A06 | Used by: npm test
 */
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a06';

const { jwtSecret } = require('../config');
const app = require('../app');
const Notification = require('../models/Notification');
const { InMemoryJobQueue } = require('../queue/jobQueue');
const smsProvider = require('../services/dummy/smsProvider');

describe('A06 Notifications & JobQueue', () => {
  let server;
  let baseUrl;
  const origFindById = Notification.findById;

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    Notification.findById = origFindById;
    await new Promise((r) => server.close(r));
  });

  it('retries 3 times on 0000 phone and records deadLetter failure', async () => {
    const q = new InMemoryJobQueue();
    q.retryDelays = [5, 5, 5];
    let attempts = 0;
    let exhausted = false;

    q.enqueue(
      'sms:test',
      { to: '9876540000', message: 'fail test' },
      async (payload, attempt) => {
        attempts = attempt;
        await smsProvider.send({ to: payload.to, message: payload.message, delayMs: 1 });
      },
      { onExhausted: async () => { exhausted = true; } }
    );

    await new Promise((r) => setTimeout(r, 120));
    assert.equal(attempts, 4); // 1 initial + 3 retries
    assert.equal(exhausted, true);
    assert.equal(q.stats().failed, 1);
    assert.equal(q.stats().deadLetter.length, 1);
  });

  it('forbids marking another user notification as read (403)', async () => {
    const nId = new mongoose.Types.ObjectId().toString();
    Notification.findById = async () => ({ _id: nId, userId: 'owner-u1', isRead: false, async save() { return this; } });
    const otherToken = jwt.sign({ id: 'other-u2', role: 'patient' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });

    const res = await fetch(`${baseUrl}/api/v1/notifications/${nId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(res.status, 403);
  });
});
