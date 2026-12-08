/**
 * CacheAdapter — Selects node-cache or redis-dummy driver from CACHE_DRIVER
 * Owner: A08, M06 | Used by: config/cache, doctorService, admin system controller
 */
const { cacheDriver } = require('../config');
const nodeAdapter = require('./nodeCacheAdapter');
const redisDummyAdapter = require('./redisDummyAdapter');

const active = cacheDriver === 'redis-dummy' ? redisDummyAdapter : nodeAdapter;

module.exports = {
  get: (key) => active.get(key),
  set: (key, value, ttlSec) => active.set(key, value, ttlSec),
  del: (key) => active.del(key),
  flush: () => active.flush(),
  stats: () => active.stats(),
  DOCTORS_CACHE_KEY: 'doctors:all',
  DOCTORS_TTL_SECONDS: 60,
  nodeAdapter,
  redisDummyAdapter,
};
