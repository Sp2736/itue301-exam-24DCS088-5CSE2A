/**
 * Paginate — Query pagination parser and response metadata builder
 * Owner: A01 | Used by: admin controllers, notificationService, paymentService
 */

/**
 * Parse page and limit from query parameters with safe bounds (limit 1..50).
 * @param {Record<string, unknown>} query
 * @returns {{ page: number, limit: number, skip: number }}
 */
function parsePagination(query = {}) {
  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, Math.floor(rawLimit)) : 10;
  return { page, limit, skip: (page - 1) * limit };
}

/**
 * Build pagination metadata object for envelope responses.
 * @param {number} total
 * @param {number} page
 * @param {number} limit
 * @returns {{ page: number, limit: number, total: number, totalPages: number }}
 */
function buildMeta(total, page, limit) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

module.exports = { parsePagination, buildMeta };
