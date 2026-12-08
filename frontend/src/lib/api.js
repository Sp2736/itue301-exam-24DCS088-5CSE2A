/**
 * ApiFetch — Shared authenticated API fetch helper throwing {status, message}
 * Owner: A01, A02 | Used by: admin pages, notifications, payments, auth pages
 */
import { request } from './api/request';

/**
 * Call an API endpoint with Bearer auth and parsed JSON envelope.
 * @param {string} path
 * @param {{ method?: string, body?: unknown, auth?: boolean }} [options]
 * @returns {Promise<any>}
 */
export async function apiFetch(path, options = {}) {
  return request(path, options);
}
