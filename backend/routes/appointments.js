/**
 * AppointmentRoutes — Protected endpoints for booking, viewing, cancelling, and status progression
 * Owner: M03, M04, M05 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const s = require('../services/appointmentService');
r.use(authGuard);
// POST /api/v1/appointments (patient only, returns 201)
r.post('/', authorize('patient'), validateAppointment, async (req, res, next) => { try { res.status(201).json({ success: true, data: await s.book(req.user.id, req.body) }); } catch (e) { next(e); } });
// GET /api/v1/appointments/my (patient only, returns 200)
r.get('/my', authorize('patient'), async (req, res, next) => { try { res.json({ success: true, data: await s.listMine(req.user.id) }); } catch (e) { next(e); } });
// PATCH /api/v1/appointments/:id/cancel (patient owner only, returns 200)
r.patch('/:id/cancel', authorize('patient'), async (req, res, next) => { try { res.json({ success: true, data: await s.cancel(req.params.id, req.user) }); } catch (e) { next(e); } });
// PATCH /api/v1/appointments/:id/reschedule (patient owner or admin, returns 200)
r.patch('/:id/reschedule', authorize('patient', 'admin'), async (req, res, next) => { try { res.json({ success: true, data: await s.reschedule(req.params.id, req.user, req.body || {}) }); } catch (e) { next(e); } });
// PATCH /api/v1/appointments/:id/status (doctor or admin, forward-only status, returns 200)
r.patch('/:id/status', authorize('doctor', 'admin'), async (req, res, next) => { try { res.json({ success: true, data: await s.advance(req.params.id, req.user) }); } catch (e) { next(e); } });
module.exports = r;
