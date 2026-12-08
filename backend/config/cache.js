/**
 * Cache — Compatibility wrapper delegating to cacheAdapter
 * Owner: M06, A08 | Used by: doctorService, admin doctors controller
 */
const adapter = require('../cache/cacheAdapter');

module.exports = {
  cache: adapter,
  DOCTORS_CACHE_KEY: adapter.DOCTORS_CACHE_KEY,
  DOCTORS_TTL_SECONDS: adapter.DOCTORS_TTL_SECONDS,
};
