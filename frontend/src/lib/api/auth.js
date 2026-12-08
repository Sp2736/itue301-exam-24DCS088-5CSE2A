/**
 * AuthAPI — Registration and login client functions (mock-capable)
 * Owner: M01 | Used by: useAuthForm
 */
import { request, USE_MOCKS } from './request';
import { delay } from './mockDb';

// Mock rule: emails containing "doctor" log in as a doctor.
const mockUser = (email, name = 'Demo User') => ({
  _id: 'u1', name, email, role: email.includes('doctor') ? 'doctor' : 'patient',
});

export async function register({ name, email, phone, password }) {
  if (USE_MOCKS) { await delay(); return { success: true, data: mockUser(email, name) }; }
  return request('/api/v1/auth/register', { method: 'POST', auth: false, body: { name, email, phone, password } });
}

export async function login({ email, password }) {
  if (USE_MOCKS) {
    await delay();
    if (!password) throw Object.assign(new Error('Invalid credentials.'), { status: 401 });
    return { success: true, token: 'mock-token', user: mockUser(email) };
  }
  return request('/api/v1/auth/login', { method: 'POST', auth: false, body: { email, password } });
}
