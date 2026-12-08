/**
 * RouteRegistry — Single mount point for all /api/v1 module routers and health
 * Owner: M01, A01 | Used by: app.js
 */
const r = require('express').Router();
const { instanceId } = require('../config');

// GET /api/v1/health (public)
r.get('/health', (req, res) => {
  res.json({ status: 'ok', instanceId, uptimeSec: Math.round(process.uptime()) });
});

r.use('/auth', require('./auth'));
r.use('/doctors', require('./doctors'));
r.use('/doctor', require('./doctor.routes'));
r.use('/appointments', require('./appointments'));
r.use('/notifications', require('./notifications.routes'));
r.use('/payments', require('./payments.routes'));
r.use('/admin', require('./admin.routes'));

module.exports = r;
