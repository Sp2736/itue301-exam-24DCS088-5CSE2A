/**
 * RedisDummyAdapter — In-process Map + TTL simulation mimicking Redis JSON storage
 * Owner: A08 | Used by: cacheAdapter
 */
const map = new Map();
const timers = new Map();
let hits = 0;
let misses = 0;

exports.get = (key) => {
  const entry = map.get(key);
  if (!entry || Date.now() >= entry.expiresAt) {
    if (entry) exports.del(key);
    misses++;
    console.log(`[REDIS-DUMMY] GET ${key} -> MISS`);
    return undefined;
  }
  hits++;
  console.log(`[REDIS-DUMMY] GET ${key} -> HIT`);
  return JSON.parse(entry.raw);
};

exports.set = (key, value, ttlSec = 60) => {
  if (timers.has(key)) clearTimeout(timers.get(key));
  const ms = ttlSec * 1000;
  map.set(key, { raw: JSON.stringify(value), expiresAt: Date.now() + ms });
  const t = setTimeout(() => {
    map.delete(key);
    timers.delete(key);
  }, ms);
  if (typeof t.unref === 'function') t.unref();
  timers.set(key, t);
  console.log(`[REDIS-DUMMY] SET ${key} ttl=${ttlSec}s`);
};

exports.del = (key) => {
  if (timers.has(key)) {
    clearTimeout(timers.get(key));
    timers.delete(key);
  }
  map.delete(key);
  console.log(`[REDIS-DUMMY] DEL ${key}`);
};

exports.flush = () => {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  map.clear();
  console.log('[REDIS-DUMMY] FLUSHALL');
};

exports.stats = () => ({
  driver: 'redis-dummy',
  hits,
  misses,
  keys: map.size,
});
