const db = require('../config/db');
const ApiError = require('../utils/apiError');
const { parsePagination, buildPaginatedMeta } = require('../utils/pagination');
const adminRepo = require('../repositories/admin.repository');
const { writeAuditLog } = require('../middleware/audit');

async function getOverview() {
  return adminRepo.getOverviewCounts();
}

async function listUsers(query) {
  const pagination = parsePagination(query);
  const { items, total } = await adminRepo.listUsers({
    role: query.role,
    status: query.status,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function updateUserStatus(currentUser, id, { status, reason }, ipAddress) {
  if (currentUser.id === id && status !== 'active') {
    throw ApiError.badRequest('Cannot suspend or deactivate your own sysadmin account');
  }

  const updated = await db.transaction(async (trx) => {
    const user = await adminRepo.findUserById(id, trx);
    if (!user) {
      throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
    }
    return adminRepo.updateUserStatus(trx, id, status);
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'ADMIN_USER_STATUS_UPDATE',
    entityType: 'users',
    entityId: id,
    metadata: { status, reason: reason || null },
    ipAddress,
  });

  return updated;
}

async function verifyDoctor(currentUser, id, { status, note }, ipAddress) {
  const updated = await db.transaction(async (trx) => {
    const doctor = await adminRepo.findDoctorById(id, trx);
    if (!doctor) {
      throw ApiError.notFound('Doctor profile not found', 'DOCTOR_NOT_FOUND');
    }
    return adminRepo.updateDoctorVerification(trx, id, {
      status,
      adminId: currentUser.id,
    });
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'ADMIN_DOCTOR_VERIFICATION',
    entityType: 'doctors',
    entityId: id,
    metadata: { status, note: note || null },
    ipAddress,
  });

  return updated;
}

async function verifyFacility(currentUser, id, { status, note }, ipAddress) {
  const updated = await db.transaction(async (trx) => {
    const facility = await adminRepo.findFacilityById(id, trx);
    if (!facility) {
      throw ApiError.notFound('Facility not found', 'FACILITY_NOT_FOUND');
    }
    return adminRepo.updateFacilityVerification(trx, id, {
      status,
      adminId: currentUser.id,
    });
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'ADMIN_FACILITY_VERIFICATION',
    entityType: 'facilities',
    entityId: id,
    metadata: { status, note: note || null },
    ipAddress,
  });

  return updated;
}

async function listFacilities(query) {
  const pagination = parsePagination(query);
  const { items, total } = await adminRepo.listFacilities({
    status: query.status,
    limit: pagination.limit,
    offset: pagination.offset,
  });
  return { items, meta: buildPaginatedMeta(total, pagination) };
}

async function listDoctors(query) {
  const pagination = parsePagination(query);
  const { items, total } = await adminRepo.listDoctors({
    status: query.status,
    limit: pagination.limit,
    offset: pagination.offset,
  });
  return { items, meta: buildPaginatedMeta(total, pagination) };
}

async function createReference(currentUser, { type, name, regionId }, ipAddress) {
  let created;
  if (type === 'region') {
    created = await adminRepo.createRegion(name);
  } else if (type === 'city') {
    if (!regionId) {
      throw ApiError.badRequest('regionId is required when creating a city', null, 'REGION_REQUIRED');
    }
    created = await adminRepo.createCity({ name, regionId });
  } else if (type === 'specialty') {
    created = await adminRepo.createSpecialty(name);
  } else {
    throw ApiError.badRequest('type must be one of: region, city, specialty', null, 'INVALID_REFERENCE_TYPE');
  }

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'ADMIN_REFERENCE_CREATE',
    entityType: 'reference',
    entityId: created.id,
    metadata: { type, name },
    ipAddress,
  });

  return created;
}

async function listAuditLogs(query) {
  const pagination = parsePagination(query);
  const { items, total } = await adminRepo.listAuditLogs({
    limit: pagination.limit,
    offset: pagination.offset,
  });
  return { items, meta: buildPaginatedMeta(total, pagination) };
}

module.exports = {
  getOverview,
  listUsers,
  updateUserStatus,
  verifyDoctor,
  verifyFacility,
  listFacilities,
  listDoctors,
  createReference,
  listAuditLogs,
};