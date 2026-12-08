/**
 * App — Express application wiring, security headers, CORS, rate limits, and routes
 * Owner: M01 | Used by: server.js, tests
 */
const express = require('express');
const cors = require('cors');
const { corsOrigins, instanceId } = require('./config');
const requestLogger = require('./middleware/requestLogger');
const rateLimiter = require('./utils/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('X-Instance-Id', instanceId);
  next();
});

app.use(cors({ origin: corsOrigins, exposedHeaders: ['X-Cache', 'X-Request-Id', 'X-Instance-Id'] }));
app.use(express.json({ limit: '100kb' }));
app.use(requestLogger);
app.use(rateLimiter({ max: 300 }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', rateLimiter({ windowMs: 60000, max: 30 }));
app.use('/api/v1', require('./routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
