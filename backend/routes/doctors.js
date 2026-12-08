/**
 * DoctorRoutes — Public doctor listing (cached) and doctor-only availability toggle
 * Owner: M02, M06 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const s = require('../services/doctorService');

// GET /api/v1/doctors (public, X-Cache: MISS|HIT)
r.get('/', async (req, res, next) => {
  try {
    const { doctors, cacheStatus } = await s.list();
    res.setHeader('X-Cache', cacheStatus);
    res.json({ success: true, data: doctors });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/v1/doctors/:id (doctor or admin, invalidates cache)
r.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    res.json({ success: true, data: await s.toggle(req.params.id, req.user) });
  } catch (e) {
    next(e);
  }
});

module.exports = r;
