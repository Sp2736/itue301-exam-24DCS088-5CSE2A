/**
 * AuthRoutes — Public registration, login, refresh rotation, logout, and password reset
 * Owner: M01, A02 | Used by: routes/index
 */
const r = require('express').Router();
const s = require('../services/authService');
const tokenService = require('../services/tokenService');
const passwordResetService = require('../services/passwordResetService');
const rateLimiter = require('../utils/rateLimiter');

const authStrictLimiter = rateLimiter({ windowMs: 60000, max: 5 });

// POST /api/v1/auth/register (public)
r.post('/register', async (req, res, next) => {
  try {
    const { token, user } = await s.register(req.body || {});
    res.status(201).json({ success: true, data: user, token, user });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/login (public, rate-limited 5/min)
r.post('/login', authStrictLimiter, async (req, res, next) => {
  try {
    const { token, refreshToken, user } = await s.login(req.body || {});
    res.json({ success: true, token, refreshToken, user });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/refresh (public, rate-limited 5/min)
r.post('/refresh', authStrictLimiter, async (req, res, next) => {
  try {
    const out = await tokenService.rotateRefreshToken((req.body || {}).refreshToken);
    res.json({ success: true, ...out });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/logout (public)
r.post('/logout', async (req, res, next) => {
  try {
    await tokenService.revokeRefreshToken((req.body || {}).refreshToken);
    res.json({ success: true, message: 'Logged out' });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/forgot-password (public, rate-limited 5/min)
r.post('/forgot-password', authStrictLimiter, async (req, res, next) => {
  try {
    const out = await passwordResetService.requestReset((req.body || {}).email);
    res.json({ success: true, ...out });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/auth/reset-password (public)
r.post('/reset-password', async (req, res, next) => {
  try {
    const { token, newPassword } = req.body || {};
    const out = await passwordResetService.confirmReset(token, newPassword);
    res.json({ success: true, ...out });
  } catch (e) {
    next(e);
  }
});

module.exports = r;
