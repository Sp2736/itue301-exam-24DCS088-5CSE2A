/**
 * AuthRoutes — Public registration and login endpoints
 * Owner: M01 | Used by: routes/index
 */
const r = require('express').Router();
const s = require('../services/authService');

// POST /api/v1/auth/register (public)
r.post('/register', async (req, res, next) => {
  try {
    const { token, user } = await s.register(req.body || {});
    res.status(201).json({ success: true, data: user, token, user });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/login (public)
r.post('/login', async (req, res, next) => {
  try {
    const { token, user } = await s.login(req.body || {});
    res.json({ success: true, token, user });
  } catch (e) {
    next(e);
  }
});

module.exports = r;
