/**
 * NotificationService — User and admin notification queries and read-state mutations
 * Owner: A06 | Used by: routes/notifications.routes, admin notifications controller
 */
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/paginate');
const escapeRegex = require('../utils/escapeRegex');

exports.listMine = async (userId, query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { userId };
  if (query.unread === 'true') filter.isRead = false;
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);
  return { items, ...buildMeta(total, page, limit) };
};

exports.unreadCount = async (userId) => {
  const count = await Notification.countDocuments({ userId, isRead: false });
  return { count };
};

exports.markRead = async (id, userId) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid notification id');
  const n = await Notification.findById(id);
  if (!n) throw new AppError(404, 'Notification not found');
  if (String(n.userId) !== String(userId)) throw new AppError(403, 'Forbidden');
  n.isRead = true;
  await n.save();
  return n;
};

exports.markAllRead = async (userId) => {
  await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
  return { updated: true };
};

exports.listAdmin = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};
  if (query.channel) filter.channel = query.channel;
  if (query.status) filter.status = query.status;
  if (query.type) filter.type = query.type;
  const q = escapeRegex(query.q);
  if (q) {
    const re = new RegExp(q, 'i');
    filter.$or = [{ title: re }, { body: re }, { to: re }];
  }
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);
  return { items, ...buildMeta(total, page, limit) };
};
