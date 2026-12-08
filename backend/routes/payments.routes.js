/**
 * PaymentRoutes — Patient dummy payment creation and history
 * Owner: A07 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const s = require('../services/paymentService');

r.use(authGuard, authorize('patient'));

// POST /api/v1/payments
r.post('/', async (req, res, next) => {
  try { res.status(201).json({ success: true, data: await s.pay(req.user.id, req.body || {}) }); } catch (e) { next(e); }
});

// GET /api/v1/payments/my
r.get('/my', async (req, res, next) => {
  try {
    const { items, ...meta } = await s.listMine(req.user.id, req.query);
    res.json({ success: true, data: items, ...meta });
  } catch (e) { next(e); }
});

module.exports = r;
