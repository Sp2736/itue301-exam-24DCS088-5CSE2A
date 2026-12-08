/**
 * NodeCacheAdapter — Cache adapter wrapping node-cache (exam default)
 * Owner: A08 | Used by: cacheAdapter
 */
const NodeCache = require('node-cache');

const store = new NodeCache({ stdTTL: 60, checkperiod: 120 });
let hits = 0;
let misses = 0;

exports.get = (key) => {
  const val = store.get(key);
  if (val === undefined) {
    misses++;
    return undefined;
  }
  hits++;
  return val;
};

exports.set = (key, value, ttlSec = 60) => {
  store.set(key, value, ttlSec);
};

exports.del = (key) => {
  store.del(key);
};

exports.flush = () => {
  store.flushAll();
};

exports.stats = () => ({
  driver: 'node',
  hits,
  misses,
  keys: store.keys().length,
});
