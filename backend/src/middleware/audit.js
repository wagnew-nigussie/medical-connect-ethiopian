const db = require('../config/db');
const logger = require('../utils/logger');

let cachedAuditColumns = null;

async function getAuditColumns() {
  if (cachedAuditColumns) return cachedAuditColumns;
  const hasAuditTable = await db.schema.hasTable('audit_logs');
  if (!hasAuditTable) return null;
  cachedAuditColumns = await db('audit_logs').columnInfo();
  return cachedAuditColumns;
}

/**
 * Persist an audit event. The audit table has evolved across migrations, so we
 * map the logical fields onto whichever concrete columns exist rather than
 * assuming a single schema.
 */
async function writeAuditLog({
  actorUserId = null,
  action,
  entityType,
  entityId = null,
  metadata = null,
  ipAddress = null,
}) {
  try {
    const columns = await getAuditColumns();
    if (!columns) {
      logger.info('Audit event (no audit_logs table)', {
        actorUserId,
        action,
        entityType,
        entityId,
        metadata,
      });
      return;
    }

    const row = {};
    if ('actor_id' in columns) row.actor_id = actorUserId;
    else if ('actor_user_id' in columns) row.actor_user_id = actorUserId;
    else if ('user_id' in columns) row.user_id = actorUserId;

    if ('action' in columns) row.action = action;
    if ('entity' in columns) row.entity = entityType;
    if ('entity_type' in columns) row.entity_type = entityType;
    else if ('resource_type' in columns) row.resource_type = entityType;

    if ('entity_id' in columns) row.entity_id = entityId ? String(entityId) : null;
    else if ('resource_id' in columns) row.resource_id = entityId ? String(entityId) : null;

    if ('meta' in columns) row.meta = metadata ? JSON.stringify(metadata) : '{}';
    else if ('metadata' in columns) row.metadata = metadata ? JSON.stringify(metadata) : null;
    else if ('details' in columns) row.details = metadata ? JSON.stringify(metadata) : null;

    if ('ip' in columns) row.ip = ipAddress;
    else if ('ip_address' in columns) row.ip_address = ipAddress;

    if (Object.keys(row).length > 0) {
      await db('audit_logs').insert(row);
    }
  } catch (err) {
    logger.warn('Failed to persist audit log entry', { action, entityType, error: err.message });
  }
}

function auditAction(action, entityType) {
  return function auditMiddleware(req, res, next) {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        writeAuditLog({
          actorUserId: req.user ? req.user.id : null,
          action,
          entityType,
          entityId: req.params?.id || null,
          metadata: { method: req.method, path: req.originalUrl, statusCode: res.statusCode },
          ipAddress: req.ip || null,
        });
      }
    });
    next();
  };
}

module.exports = {
  writeAuditLog,
  auditAction,
};
