/**
 * Cache — Shared in-memory node-cache instance (TTL 60s)
 * Owner: M06 | Used by: doctorService
 */
const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = {
  cache,
  DOCTORS_CACHE_KEY: 'doctors:all',
  DOCTORS_TTL_SECONDS: 60,
};
