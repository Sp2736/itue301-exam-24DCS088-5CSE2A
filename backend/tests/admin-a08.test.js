/**
 * AdminA08Tests — Dual cache drivers (node & redis-dummy) and admin-only system/stats gates
 * Owner: A08 | Used by: npm test
 */
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-a08';

const { jwtSecret } = require('../config');
const app = require('../app');
const { nodeAdapter, redisDummyAdapter } = require('../cache/cacheAdapter');

describe('A08 Cache Adapters & System Monitor', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((r) => server.close(r));
  });

  it('both node and redis-dummy adapters return MISS then HIT and invalidate on del', () => {
    for (const adapter of [nodeAdapter, redisDummyAdapter]) {
      adapter.flush();
      assert.equal(adapter.get('doctors:all'), undefined);
      adapter.set('doctors:all', [{ name: 'Dr. A' }], 60);
      assert.deepEqual(adapter.get('doctors:all'), [{ name: 'Dr. A' }]);
      adapter.del('doctors:all');
      assert.equal(adapter.get('doctors:all'), undefined);
    }
  });

  it('restricts /admin/system to admin role (403 for patient, 200 for admin)', async () => {
    const patTok = jwt.sign({ id: 'p1', role: 'patient' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });
    const admTok = jwt.sign({ id: 'a1', role: 'admin' }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' });

    const r403 = await fetch(`${baseUrl}/api/v1/admin/system`, { headers: { Authorization: `Bearer ${patTok}` } });
    assert.equal(r403.status, 403);

    const r200 = await fetch(`${baseUrl}/api/v1/admin/system`, { headers: { Authorization: `Bearer ${admTok}` } });
    assert.equal(r200.status, 200);
    const json = await r200.json();
    assert.ok(json.data.cache && json.data.queue);
  });
});
