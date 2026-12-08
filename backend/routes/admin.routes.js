/**
 * AdminRoutes — Single admin-guarded router mounting all /api/v1/admin endpoints
 * Owner: A01, A03 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const users = require('../controllers/admin/users.controller');
const doctors = require('../controllers/admin/doctors.controller');
const appointments = require('../controllers/admin/appointments.controller');
const notifications = require('../controllers/admin/notifications.controller');
const payments = require('../controllers/admin/payments.controller');
const stats = require('../controllers/admin/stats.controller');
const system = require('../controllers/admin/system.controller');

r.use(authGuard, authorize('admin'));

r.get('/users', users.listUsers);
r.get('/users/:id', users.getUser);
r.post('/users', users.createUser);
r.patch('/users/:id', users.updateUser);
r.patch('/users/:id/status', users.updateUserStatus);
r.post('/users/:id/send-reset', users.sendUserReset);

r.get('/doctors', doctors.listDoctors);
r.post('/doctors', doctors.createDoctor);
r.put('/doctors/:id', doctors.updateDoctor);
r.delete('/doctors/:id', doctors.deleteDoctor);
r.patch('/doctors/:id/link-user', doctors.linkUser);
r.delete('/doctors/:id/link-user', doctors.unlinkUser);

r.get('/appointments', appointments.listAppointments);
r.get('/appointments/:id', appointments.getAppointment);
r.patch('/appointments/:id/cancel', appointments.cancelAppointment);
r.patch('/appointments/:id/status', appointments.advanceAppointment);

r.get('/notifications', notifications.listNotifications);

r.get('/payments', payments.listPayments);
r.post('/payments/:id/refund', payments.refundPayment);
r.patch('/payments/:id/mark-paid', payments.markPaid);

r.get('/stats', stats.getStats);
r.get('/system', system.getSystem);
r.post('/system/cache/clear', system.clearCache);

module.exports = r;
