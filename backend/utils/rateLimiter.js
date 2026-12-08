/**
 * RateLimiter — In-memory fixed-window rate limiter with bounded map cleanup
 * Owner: M01 | Used by: app.js
 */
module.exports = ({ windowMs = 60000, max = 100 } = {}) => {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 1000) {
      for (const [key, val] of hits) {
        if (now > val.reset) hits.delete(key);
      }
    }
    const rec = hits.get(req.ip);
    if (!rec || now > rec.reset) {
      hits.set(req.ip, { count: 1, reset: now + windowMs });
    } else if (++rec.count > max) {
      return res.status(429).json({ success: false, message: 'Too many requests' });
    }
    next();
  };
};
