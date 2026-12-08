/**
 * Authorize — Role-based route access guard returning 403 on mismatch
 * Owner: M01 | Used by: routes/doctors, routes/appointments
 */
/**
 * Require req.user.role to match one of the allowed roles.
 * @param {...string} roles
 */
module.exports = (...roles) => (req, res, next) =>
  roles.includes(req.user && req.user.role) ? next() : res.status(403).json({ success: false, message: 'Forbidden' });
