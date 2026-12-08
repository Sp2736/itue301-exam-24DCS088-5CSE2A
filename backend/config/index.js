/**
 * Config — Validated environment configuration loaded once at startup
 * Owner: M01, A01 | Used by: app.js, server.js, db.js, authGuard, services/*
 */
require('dotenv').config();

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(', ')}`);
  process.exit(1);
}

module.exports = {
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  port: Number(process.env.PORT) || 5000,
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((s) => s.trim()),
  demoMode: process.env.DEMO_MODE !== 'false',
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS) || 7,
  resetTokenMinutes: Number(process.env.RESET_TOKEN_MINUTES) || 15,
  dummySmsDelayMs: Number(process.env.DUMMY_SMS_DELAY_MS ?? 2000),
  dummyPaymentDelayMs: Number(process.env.DUMMY_PAYMENT_DELAY_MS ?? 1500),
  cacheDriver: process.env.CACHE_DRIVER || 'node',
  instanceId: process.env.INSTANCE_ID || 'local',
};
