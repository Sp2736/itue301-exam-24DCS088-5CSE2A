/**
 * ErrorHandler — 404 fallback and centralized error mapping without stack traces
 * Owner: M01 | Used by: app.js
 */
module.exports = {
  notFound: (req, res) => res.status(404).json({ success: false, message: 'Route not found' }),
  errorHandler: (err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: 'Validation failed', messages, errors: messages });
    }
    if (err.code === 11000) {
      const kp = err.keyPattern || {};
      const msg = kp.timeSlot || kp.slotLock ? 'Slot already booked' : 'Duplicate value already exists';
      return res.status(409).json({ success: false, message: msg });
    }
    if (err.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid identifier' });
    }
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message,
        ...(err.messages && { messages: err.messages, errors: err.messages }),
      });
    }
    console.error(`[ERROR] ${req.id}: ${err.message}`);
    res.status(500).json({ success: false, message: 'Internal server error' });
  },
};
