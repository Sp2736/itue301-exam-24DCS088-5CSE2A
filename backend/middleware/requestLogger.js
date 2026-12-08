/**
 * RequestLogger — Attaches X-Request-Id and logs request method, path, status, and duration
 * Owner: M01 | Used by: app.js
 */
const crypto = require('crypto');
module.exports = (req, res, next) => {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[${req.method}] [${req.originalUrl.split('?')[0]}] [${res.statusCode}] [${Date.now() - start}ms]`);
  });
  next();
};
