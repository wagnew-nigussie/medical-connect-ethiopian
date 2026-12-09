const db = require('../config/db');

async function listUserNotifications(userId, { unreadOnly, limit, offset }) {
  const query = db('notifications').where('user_id', userId);

  if (unreadOnly) {
    query.whereNull('read_at');
  }

  const [{ count }] = await query.clone().count({ count: '*' });

  const items = await query
    .clone()
    .select('*')
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);

  return { items, total: Number(count) || 0 };
}

async function findNotificationById(id, trx = db) {
  return trx('notifications')
    .where('id', id)
    .first();
}

async function markNotificationRead(trx, id) {
  const [updated] = await trx('notifications')
    .where('id', id)
    .update({
      read_at: trx.fn.now(),
    })
    .returning('*');

  return updated;
}

async function markAllUserNotificationsRead(trx, userId) {
  const updated = await trx('notifications')
    .where('user_id', userId)
    .whereNull('read_at')
    .update({
      read_at: trx.fn.now(),
    })
    .returning('*');

  return updated.length;
}

module.exports = {
  listUserNotifications,
  findNotificationById,
  markNotificationRead,
  markAllUserNotificationsRead,
};