const db = require('../config/db');
const ApiError = require('../utils/apiError');
const { parsePagination, buildPaginatedMeta } = require('../utils/pagination');
const complaintsRepo = require('../repositories/complaints.repository');
const { writeAuditLog } = require('../middleware/audit');

const ALLOWED_STATUS_TRANSITIONS = {
  open: ['in_review', 'resolved', 'dismissed'],
  in_review: ['resolved', 'dismissed'],
  resolved: [],
  dismissed: [],
};

async function createComplaint(currentUser, payload, ipAddress) {
  const created = await db.transaction(async (trx) =>
    complaintsRepo.createComplaint(trx, {
      userId: currentUser.id,
      subject: payload.subject,
      body: payload.description,
    })
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'COMPLAINT_CREATE',
    entityType: 'complaints',
    entityId: created.id,
    metadata: { status: created.status },
    ipAddress,
  });

  return created;
}

async function listComplaints(currentUser, query) {
  const pagination = parsePagination(query);
  const canViewAll = ['sysadmin', 'facility_admin'].includes(currentUser.role);

  const { items, total } = await complaintsRepo.listComplaints({
    userId: canViewAll ? query.userId : currentUser.id,
    status: query.status,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function getComplaintById(currentUser, id) {
  const complaint = await complaintsRepo.findComplaintById(id);
  if (!complaint) {
    throw ApiError.notFound('Complaint not found', 'COMPLAINT_NOT_FOUND');
  }

  const canViewAll = ['sysadmin', 'facility_admin'].includes(currentUser.role);
  if (!canViewAll && complaint.user_id !== currentUser.id) {
    throw ApiError.forbidden('You do not have access to this complaint', 'FORBIDDEN_COMPLAINT');
  }

  return complaint;
}

async function updateComplaintStatus(currentUser, id, payload, ipAddress) {
  const updated = await db.transaction(async (trx) => {
    const complaint = await complaintsRepo.findComplaintById(id, trx);
    if (!complaint) {
      throw ApiError.notFound('Complaint not found', 'COMPLAINT_NOT_FOUND');
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[complaint.status] || [];
    if (!allowedNext.includes(payload.status)) {
      throw ApiError.conflict(
        `Cannot transition complaint from ${complaint.status} to ${payload.status}`,
        'INVALID_COMPLAINT_TRANSITION'
      );
    }

    return complaintsRepo.updateComplaintStatus(trx, id, {
      status: payload.status,
      resolution_note: payload.resolutionNote ?? complaint.resolution_note ?? null,
      handled_by: currentUser.id,
    });
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'COMPLAINT_STATUS_UPDATE',
    entityType: 'complaints',
    entityId: id,
    metadata: { status: updated.status },
    ipAddress,
  });

  return updated;
}

module.exports = {
  createComplaint,
  listComplaints,
  getComplaintById,
  updateComplaintStatus,
};