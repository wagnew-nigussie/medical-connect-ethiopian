const db = require('../config/db');
const ApiError = require('../utils/apiError');
const { parsePagination, buildPaginatedMeta } = require('../utils/pagination');
const notificationsRepo = require('../repositories/notifications.repository');
const { writeAuditLog } = require('../middleware/audit');

async function listNotifications(currentUser, query) {
  const pagination = parsePagination(query);
  const unreadOnly = query.unreadOnly === 'true' || query.unreadOnly === true;

  const { items, total } = await notificationsRepo.listUserNotifications(currentUser.id, {
    unreadOnly,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function markAsRead(currentUser, id, ipAddress) {
  const updated = await db.transaction(async (trx) => {
    const notification = await notificationsRepo.findNotificationById(id, trx);
    if (!notification) {
      throw ApiError.notFound('Notification not found', 'NOTIFICATION_NOT_FOUND');
    }

    if (currentUser.role !== 'sysadmin' && notification.user_id !== currentUser.id) {
      throw ApiError.forbidden('You do not have access to this notification', 'FORBIDDEN_NOTIFICATION');
    }

    if (notification.read_at) {
      return notification;
    }

    return notificationsRepo.markNotificationRead(trx, id);
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'NOTIFICATION_READ',
    entityType: 'notifications',
    entityId: id,
    metadata: {},
    ipAddress,
  });

  return updated;
}

async function markAllAsRead(currentUser, ipAddress) {
  const updatedCount = await db.transaction(async (trx) =>
    notificationsRepo.markAllUserNotificationsRead(trx, currentUser.id)
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'NOTIFICATION_READ_ALL',
    entityType: 'notifications',
    entityId: currentUser.id,
    metadata: { updatedCount },
    ipAddress,
  });

  return { updatedCount };
}

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead,
};