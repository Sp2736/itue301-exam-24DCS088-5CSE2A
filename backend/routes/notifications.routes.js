/**
 * NotificationRoutes — User notification inbox, unread badge count, and read toggles
 * Owner: A06 | Used by: routes/index
 */
const r = require('express').Router();
const authGuard = require('../middleware/authGuard');
const s = require('../services/notificationService');

r.use(authGuard);

// GET /api/v1/notifications/my
r.get('/my', async (req, res, next) => {
  try {
    const { items, ...meta } = await s.listMine(req.user.id, req.query);
    res.json({ success: true, data: items, ...meta });
  } catch (e) { next(e); }
});

// GET /api/v1/notifications/unread-count
r.get('/unread-count', async (req, res, next) => {
  try { res.json({ success: true, data: await s.unreadCount(req.user.id) }); } catch (e) { next(e); }
});

// PATCH /api/v1/notifications/read-all
r.patch('/read-all', async (req, res, next) => {
  try { res.json({ success: true, data: await s.markAllRead(req.user.id) }); } catch (e) { next(e); }
});

// PATCH /api/v1/notifications/:id/read
r.patch('/:id/read', async (req, res, next) => {
  try { res.json({ success: true, data: await s.markRead(req.params.id, req.user.id) }); } catch (e) { next(e); }
});

module.exports = r;
