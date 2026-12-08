/**
 * Request — Shared HTTP fetch wrapper with auth hooks, timeout, and error normalization
 * Owner: M01 | Used by: lib/api/*
 */
const RAW_BASE = ((typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000').replace(/\/+$/, '');
export const USE_MOCKS = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_USE_MOCKS === 'true';
const TIMEOUT_MS = 10000;

export function buildUrl(path) {
  const base = RAW_BASE.endsWith('/api/v1') && path.startsWith('/api/v1')
    ? RAW_BASE.slice(0, -'/api/v1'.length)
    : RAW_BASE;
  return `${base}${path}`;
}

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Auth hooks are set by AuthContext (token getter, 401 handler).
const hooks = { getToken: () => null, onUnauthorized: () => {} };
export const setAuthHooks = (h) => Object.assign(hooks, h);

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const headers = { 'Content-Type': 'application/json' };
  const token = hooks.getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(buildUrl(path), {
      method,
      headers,
      signal: controller.signal,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && auth) hooks.onUnauthorized();
      throw new ApiError(res.status, data.message || 'Something went wrong.', data.errors || data.messages);
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') throw new ApiError(0, 'The request timed out. Please try again.');
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}
