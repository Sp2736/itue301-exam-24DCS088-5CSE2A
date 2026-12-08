/**
 * AdminRoutes — Single admin-guarded router mounting all /api/v1/admin endpoints
 * Owner: A01, A03 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const users = require('../controllers/admin/users.controller');

r.use(authGuard, authorize('admin'));

r.get('/users', users.listUsers);
r.get('/users/:id', users.getUser);
r.post('/users', users.createUser);
r.patch('/users/:id', users.updateUser);
r.patch('/users/:id/status', users.updateUserStatus);
r.post('/users/:id/send-reset', users.sendUserReset);

module.exports = r;
