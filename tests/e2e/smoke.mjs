/**
 * SmokeE2E — Black-box post-merge smoke and contract verification suite
 * Owner: M01-M06 | Used by: node tests/e2e/smoke.mjs
 */
import assert from 'node:assert/strict';

const API_BASE = process.env.SMOKE_API_URL || 'http://127.0.0.1:5055';
const WEB_BASE = process.env.SMOKE_WEB_URL || 'http://127.0.0.1:4173';
const DOCTOR_EMAIL = process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.test';
const DOCTOR_PASSWORD = process.env.SEED_DOCTOR_PASSWORD;

if (!DOCTOR_PASSWORD) {
  console.error('Missing SEED_DOCTOR_PASSWORD');
  process.exit(1);
}

async function req(url, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, json };
}

(async () => {
  // 1. Frontend built preview responds 200
  const htmlRes = await fetch(`${WEB_BASE}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes('<div id="root"></div>'), 'Built frontend root missing');

  // 2. Backend health
  const health = await req(`${API_BASE}/health`);
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'ok');

  // 3. Register + Login (patient) + Login (doctor)
  const ts = Date.now();
  const patientEmail = `smoke_${ts}@medislot.test`;
  const reg = await req(`${API_BASE}/api/v1/auth/register`, {
    method: 'POST',
    body: { name: 'Smoke Patient', email: patientEmail, phone: '9876500001', password: 'SmokePass123' },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.success, true);
  assert.equal(reg.json.data.role, 'patient');
  assert.ok(reg.json.token);

  const pLogin = await req(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    body: { email: patientEmail, password: 'SmokePass123' },
  });
  assert.equal(pLogin.status, 200);
  assert.ok(pLogin.json.token);
  const patientToken = pLogin.json.token;

  const dLogin = await req(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    body: { email: DOCTOR_EMAIL, password: DOCTOR_PASSWORD },
  });
  assert.equal(dLogin.status, 200);
  const doctorToken = dLogin.json.token;

  // 4. Doctors list cache (MISS -> HIT -> PATCH invalidate -> MISS)
  const d1 = await req(`${API_BASE}/api/v1/doctors`);
  assert.equal(d1.status, 200);
  assert.equal(d1.headers.get('x-cache'), 'MISS');
  assert.ok(d1.json.data.length >= 4);

  const d2 = await req(`${API_BASE}/api/v1/doctors`);
  assert.equal(d2.status, 200);
  assert.equal(d2.headers.get('x-cache'), 'HIT');

  const availDoc = d1.json.data.find((d) => d.isAvailable);
  assert.ok(availDoc, 'Expected at least one available doctor');

  const t1 = await req(`${API_BASE}/api/v1/doctors/${availDoc._id}`, { method: 'PATCH', token: doctorToken });
  assert.equal(t1.status, 200);
  assert.equal(t1.json.data.isAvailable, !availDoc.isAvailable);
  const d3 = await req(`${API_BASE}/api/v1/doctors`);
  assert.equal(d3.headers.get('x-cache'), 'MISS');

  // Restore availability
  await req(`${API_BASE}/api/v1/doctors/${availDoc._id}`, { method: 'PATCH', token: doctorToken });

  // 5. Book -> My Appointments -> Cancel -> Rebook same slot -> Advance status
  const futureDate = new Date(Date.now() + 86400000 * 45).toISOString().slice(0, 10);
  const bStart = Date.now();
  const booked = await req(`${API_BASE}/api/v1/appointments`, {
    method: 'POST',
    token: patientToken,
    body: { doctorId: availDoc._id, date: futureDate, timeSlot: '11:00', visitType: 'video', fee: 1 },
  });
  assert.equal(booked.status, 201);
  assert.ok(Date.now() - bStart < 1500, 'Booking blocked on async reminder');
  assert.equal(booked.json.data.fee, Math.round(availDoc.consultationFee * 0.8));

  const my = await req(`${API_BASE}/api/v1/appointments/my`, { token: patientToken });
  assert.equal(my.status, 200);
  assert.equal(my.json.data.length, 1);
  assert.equal(my.json.data[0].doctorId.name, availDoc.name);

  const cancelled = await req(`${API_BASE}/api/v1/appointments/${booked.json.data._id}/cancel`, {
    method: 'PATCH',
    token: patientToken,
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.json.data.status, 'cancelled');

  // Rebook the cancelled slot
  const rebooked = await req(`${API_BASE}/api/v1/appointments`, {
    method: 'POST',
    token: patientToken,
    body: { doctorId: availDoc._id, date: futureDate, timeSlot: '11:00', visitType: 'in-person' },
  });
  assert.equal(rebooked.status, 201);
  assert.equal(rebooked.json.data.fee, availDoc.consultationFee);

  // Advance status forward-only to completed, then expect 400
  for (const expected of ['checked-in', 'in-consultation', 'completed']) {
    const adv = await req(`${API_BASE}/api/v1/appointments/${rebooked.json.data._id}/status`, {
      method: 'PATCH',
      token: doctorToken,
    });
    assert.equal(adv.status, 200);
    assert.equal(adv.json.data.status, expected);
  }
  const over = await req(`${API_BASE}/api/v1/appointments/${rebooked.json.data._id}/status`, {
    method: 'PATCH',
    token: doctorToken,
  });
  assert.equal(over.status, 400);

  console.log('E2E SMOKE & CONTRACT CHECK: ALL PASSED (patientId=' + reg.json.user._id + ')');
})().catch((err) => {
  console.error('SMOKE TEST FAILED:', err);
  process.exit(1);
});
