/**
 * RouteRegistry — Single mount point for all /api/v1 module routers
 * Owner: M01 | Used by: app.js
 */
const r = require('express').Router();
r.use('/auth', require('./auth'));
r.use('/doctors', require('./doctors'));
r.use('/appointments', require('./appointments'));
module.exports = r;
