/**
 * FrontendTests — Unit tests for formatting, fee calculation, validation, and API URLs
 * Owner: M01-M05 | Used by: npm test
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, computeFee, STATUS_COLORS } from '../src/lib/format.js';
import { buildUrl, ApiError, request, setAuthHooks } from '../src/lib/api/request.js';
import { MODULES } from '../src/lib/modules.js';

describe('format helpers', () => {
  it('formats UTC ISO date to DD/MM/YYYY', () => {
    assert.equal(formatDate('2026-12-08T00:00:00.000Z'), '08/12/2026');
  });

  it('computes 20% discounted fee for video visits and full fee for in-person', () => {
    assert.equal(computeFee(500, 'in-person'), 500);
    assert.equal(computeFee(500, 'video'), 400);
    assert.equal(computeFee(999, 'video'), 799);
  });

  it('defines status colors for all 5 lifecycle states', () => {
    for (const s of ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled']) {
      assert.ok(STATUS_COLORS[s]);
    }
  });
});

describe('modules registry', () => {
  it('wires auth, book, my-appointments, doctor, and admin routes', () => {
    const keys = MODULES.map((m) => m.key);
    assert.deepEqual(keys, ['auth', 'book', 'my-appointments', 'doctor', 'admin']);
  });
});

describe('request wrapper', () => {
  it('normalizes URL without duplicating /api/v1', () => {
    assert.equal(buildUrl('/api/v1/doctors'), 'http://localhost:5000/api/v1/doctors');
  });

  it('triggers onUnauthorized on 401 and normalizes error details', async () => {
    const origFetch = globalThis.fetch;
    let loggedOut = false;
    setAuthHooks({ getToken: () => 'tok', onUnauthorized: () => { loggedOut = true; } });
    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid or expired token' }),
    });
    try {
      await assert.rejects(
        () => request('/api/v1/appointments/my'),
        (err) => err instanceof ApiError && err.status === 401 && err.message === 'Invalid or expired token'
      );
      assert.equal(loggedOut, true);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
