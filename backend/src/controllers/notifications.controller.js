const asyncHandler = require('../utils/asyncHandler');
const notificationsService = require('../services/notifications.service');

const list = asyncHandler(async (req, res) => {
  const data = await notificationsService.listNotifications(req.user, req.query);
  res.status(200).json({ success: true, data });
});

const markRead = asyncHandler(async (req, res) => {
  const data = await notificationsService.markAsRead(req.user, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

const markAllRead = asyncHandler(async (req, res) => {
  const data = await notificationsService.markAllAsRead(req.user, req.ip);
  res.status(200).json({ success: true, data });
});

module.exports = {
  list,
  markRead,
  markAllRead,
};