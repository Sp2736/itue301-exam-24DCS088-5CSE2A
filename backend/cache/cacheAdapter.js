/**
 * CacheAdapter — Selects node-cache or redis-dummy driver from CACHE_DRIVER
 * Owner: A08, M06 | Used by: config/cache, doctorService, admin system controller
 */
const { cacheDriver } = require('../config');
const nodeAdapter = require('./nodeCacheAdapter');
const redisDummyAdapter = require('./redisDummyAdapter');

const active = cacheDriver === 'redis-dummy' ? redisDummyAdapter : nodeAdapter;

module.exports = {
  get: (...args) => active.get(...args),
  set: (...args) => active.set(...args),
  del: (...args) => active.del(...args),
  flush: (...args) => active.flush(...args),
  stats: () => active.stats(),
  DOCTORS_CACHE_KEY: 'doctors:all',
  DOCTORS_TTL_SECONDS: 60,
  nodeAdapter,
  redisDummyAdapter,
};
