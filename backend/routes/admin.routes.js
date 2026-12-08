/**
 * AdminRoutes — Single admin-guarded router mounting all /api/v1/admin endpoints
 * Owner: A01 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

r.use(authGuard, authorize('admin'));

module.exports = r;
