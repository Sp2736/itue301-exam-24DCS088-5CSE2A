/**
 * AuthAPI — Registration, login, and password-reset client functions
 * Owner: M01, A02 | Used by: useAuthForm, ForgotPasswordPage, ResetPasswordPage
 */
import { request, USE_MOCKS } from './request';
import { delay } from './mockDb';

const mockUser = (email, name = 'Demo User') => ({
  _id: 'u1', name, email, role: email.includes('admin') ? 'admin' : email.includes('doctor') ? 'doctor' : 'patient',
});

export async function register({ name, email, phone, password }) {
  if (USE_MOCKS) { await delay(); return { success: true, data: mockUser(email, name) }; }
  return request('/api/v1/auth/register', { method: 'POST', auth: false, body: { name, email, phone, password } });
}

export async function login({ email, password }) {
  if (USE_MOCKS) {
    await delay();
    if (!password) throw Object.assign(new Error('Invalid credentials.'), { status: 401 });
    return { success: true, token: 'mock-token', refreshToken: 'mock-refresh', user: mockUser(email) };
  }
  return request('/api/v1/auth/login', { method: 'POST', auth: false, body: { email, password } });
}

export async function forgotPassword(email) {
  return request('/api/v1/auth/forgot-password', { method: 'POST', auth: false, body: { email } });
}

export async function resetPassword(token, newPassword) {
  return request('/api/v1/auth/reset-password', { method: 'POST', auth: false, body: { token, newPassword } });
}
