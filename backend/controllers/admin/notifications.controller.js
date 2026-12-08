/**
 * AdminNotificationsController — System-wide notification audit log for admins
 * Owner: A06 | Used by: routes/admin.routes
 */
const s = require('../../services/notificationService');

/**
 * GET /api/v1/admin/notifications
 */
exports.listNotifications = async (req, res, next) => {
  try {
    const { items, ...meta } = await s.listAdmin(req.query);
    res.json({ success: true, data: items, ...meta });
  } catch (e) {
    next(e);
  }
};
