/**
 * AuthGuard — Verifies Bearer JWT (HS256) and attaches req.user
 * Owner: M01 | Used by: routes/doctors, routes/appointments
 */
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

module.exports = (req, res, next) => {
  const h = req.headers.authorization || '';
  const [scheme, token] = h.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  try {
    const p = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: p.id, role: p.role };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};
