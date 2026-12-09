const crypto = require('crypto');
const db = require('../config/db');
const ApiError = require('../utils/apiError');
const facilityRepo = require('../repositories/facility.repository');
const authRepo = require('../repositories/auth.repository');
const { hashPassword } = require('../utils/password');
const { writeAuditLog } = require('../middleware/audit');

async function requireAdminFacility(userId, trx = db) {
  const facility = await facilityRepo.findFacilityByAdmin(userId, trx);
  if (!facility) {
    throw ApiError.notFound('No facility is linked to this administrator account', 'FACILITY_NOT_FOUND');
  }
  return facility;
}

async function registerFacility(payload, ipAddress) {
  const admin = payload.admin || {};
  const email = (admin.email || payload.adminEmail || '').trim().toLowerCase() || null;
  const phone = (admin.phone || payload.adminPhone || '').trim() || null;
  const password = admin.password || payload.adminPassword;
  const fullName = (admin.fullName || payload.adminFullName || 'Facility Administrator').trim();

  if (!email && !phone) {
    throw ApiError.badRequest('Administrator email or phone is required', null, 'ADMIN_IDENTIFIER_REQUIRED');
  }
  if (!password || password.length < 8) {
    throw ApiError.badRequest('Administrator password must be at least 8 characters', null, 'WEAK_PASSWORD');
  }

  const [existingPhone, existingEmail] = await Promise.all([
    phone ? authRepo.findUserByPhone(phone) : null,
    email ? authRepo.findUserByEmail(email) : null,
  ]);
  if (existingPhone || existingEmail) {
    throw ApiError.conflict('An account already exists for this administrator', 'ADMIN_EXISTS');
  }

  const [firstName, ...rest] = fullName.split(/\s+/);
  const lastName = rest.join(' ') || 'Admin';
  const passwordHash = await hashPassword(password);

  const result = await db.transaction(async (trx) => {
    const [user] = await trx('users')
      .insert({
        phone,
        email,
        password_hash: passwordHash,
        role: 'facility_admin',
        status: 'active',
      })
      .returning(['id', 'phone', 'email', 'role', 'status']);

    const facility = await facilityRepo.createFacility(trx, {
      name: payload.name,
      type: payload.type,
      cityId: payload.cityId,
      address: payload.address,
      phone: payload.phone,
      lat: payload.lat,
      lng: payload.lng,
      createdBy: user.id,
    });

    await facilityRepo.linkAdministrator(trx, user.id, facility.id);

    return { facility, user, adminName: `${firstName} ${lastName}`.trim() };
  });

  await writeAuditLog({
    actorUserId: result.user.id,
    action: 'FACILITY_REGISTER',
    entityType: 'facilities',
    entityId: result.facility.id,
    metadata: { name: result.facility.name, type: result.facility.type },
    ipAddress,
  });

  return {
    facilityId: result.facility.id,
    verificationStatus: result.facility.status,
    admin: { id: result.user.id, name: result.adminName, role: result.user.role },
  };
}

async function getOwnFacility(userId) {
  const facility = await requireAdminFacility(userId);
  const [departments, doctors, hours] = await Promise.all([
    facilityRepo.listDepartments(facility.id),
    facilityRepo.listDoctors(facility.id),
    facilityRepo.listHours(facility.id),
  ]);
  return { ...facility, departments, doctors, hours };
}

async function updateOwnFacility(userId, payload, ipAddress) {
  const facility = await requireAdminFacility(userId);
  const allowed = ['name', 'type', 'cityId', 'address', 'phone', 'lat', 'lng', 'description'];
  const patch = {};
  const columnMap = {
    cityId: 'city_id',
    description: 'description',
  };

  for (const key of allowed) {
    if (payload[key] !== undefined) {
      patch[columnMap[key] || key] = payload[key];
    }
  }

  if (Object.keys(patch).length === 0) {
    throw ApiError.badRequest('At least one facility field is required', null, 'EMPTY_UPDATE');
  }

  const updated = await db.transaction(async (trx) =>
    facilityRepo.updateFacility(trx, facility.id, patch)
  );

  await writeAuditLog({
    actorUserId: userId,
    action: 'FACILITY_UPDATE',
    entityType: 'facilities',
    entityId: facility.id,
    metadata: { fields: Object.keys(patch) },
    ipAddress,
  });

  return updated;
}

async function getOverview(userId) {
  const facility = await requireAdminFacility(userId);
  const overview = await facilityRepo.getOverview(facility.id);
  return { facilityId: facility.id, facilityName: facility.name, status: facility.status, ...overview };
}

async function listDepartments(userId, includeInactive) {
  const facility = await requireAdminFacility(userId);
  return facilityRepo.listDepartments(facility.id, { includeInactive });
}

async function createDepartment(userId, payload, ipAddress) {
  const facility = await requireAdminFacility(userId);
  const created = await db.transaction(async (trx) =>
    facilityRepo.createDepartment(trx, facility.id, payload)
  );
  await writeAuditLog({
    actorUserId: userId,
    action: 'DEPARTMENT_CREATE',
    entityType: 'departments',
    entityId: created.id,
    metadata: { name: created.name },
    ipAddress,
  });
  return created;
}

async function updateDepartment(userId, id, payload, ipAddress) {
  const facility = await requireAdminFacility(userId);
  const department = await facilityRepo.findDepartment(facility.id, id);
  if (!department) throw ApiError.notFound('Department not found', 'DEPARTMENT_NOT_FOUND');

  const updated = await db.transaction(async (trx) =>
    facilityRepo.updateDepartment(trx, facility.id, id, payload)
  );
  await writeAuditLog({
    actorUserId: userId,
    action: 'DEPARTMENT_UPDATE',
    entityType: 'departments',
    entityId: id,
    metadata: payload,
    ipAddress,
  });
  return updated;
}

async function deactivateDepartment(userId, id, ipAddress) {
  const facility = await requireAdminFacility(userId);
  const department = await facilityRepo.findDepartment(facility.id, id);
  if (!department) throw ApiError.notFound('Department not found', 'DEPARTMENT_NOT_FOUND');

  await db.transaction(async (trx) =>
    facilityRepo.updateDepartment(trx, facility.id, id, { is_active: false })
  );
  await writeAuditLog({
    actorUserId: userId,
    action: 'DEPARTMENT_DEACTIVATE',
    entityType: 'departments',
    entityId: id,
    metadata: {},
    ipAddress,
  });
  return { id, isActive: false };
}

async function listDoctors(userId) {
  const facility = await requireAdminFacility(userId);
  return facilityRepo.listDoctors(facility.id);
}

async function addDoctor(userId, payload, ipAddress) {
  const facility = await requireAdminFacility(userId);

  const phone = (payload.phone || '').trim() || null;
  const email = (payload.email || '').trim().toLowerCase() || null;
  if (!phone && !email) {
    throw ApiError.badRequest('Doctor phone or email is required', null, 'DOCTOR_IDENTIFIER_REQUIRED');
  }

  const [existingPhone, existingEmail] = await Promise.all([
    phone ? authRepo.findUserByPhone(phone) : null,
    email ? authRepo.findUserByEmail(email) : null,
  ]);
  if (existingPhone || existingEmail) {
    throw ApiError.conflict('A user already exists for this doctor', 'DOCTOR_EXISTS');
  }

  const temporaryPassword = payload.password || crypto.randomBytes(6).toString('base64url');
  const passwordHash = await hashPassword(temporaryPassword);

  const created = await db.transaction(async (trx) => {
    const [user] = await trx('users')
      .insert({
        phone,
        email,
        password_hash: passwordHash,
        role: 'doctor',
        status: 'active',
      })
      .returning(['id', 'phone', 'email', 'role', 'status']);

    const [doctor] = await trx('doctors')
      .insert({
        user_id: user.id,
        first_name: payload.firstName,
        last_name: payload.lastName,
        specialty_id: payload.specialtyId || null,
        license_no: payload.licenseNo || null,
        bio: payload.bio || null,
        verification_status: 'pending',
      })
      .returning('*');

    await facilityRepo.linkDoctor(trx, facility.id, doctor.id);
    return { user, doctor };
  });

  await writeAuditLog({
    actorUserId: userId,
    action: 'FACILITY_DOCTOR_ADD',
    entityType: 'doctors',
    entityId: created.doctor.id,
    metadata: { facilityId: facility.id },
    ipAddress,
  });

  return {
    ...created.doctor,
    verificationStatus: created.doctor.verification_status,
    temporaryPassword: payload.password ? undefined : temporaryPassword,
  };
}

async function getHours(userId) {
  const facility = await requireAdminFacility(userId);
  return facilityRepo.listHours(facility.id);
}

async function setHours(userId, hours, ipAddress) {
  const facility = await requireAdminFacility(userId);
  const result = await db.transaction(async (trx) =>
    facilityRepo.replaceHours(trx, facility.id, hours)
  );
  await writeAuditLog({
    actorUserId: userId,
    action: 'FACILITY_HOURS_UPDATE',
    entityType: 'facility_hours',
    entityId: facility.id,
    metadata: { count: hours.length },
    ipAddress,
  });
  return result;
}

async function listClosures(userId) {
  const facility = await requireAdminFacility(userId);
  return facilityRepo.listClosures(facility.id);
}

async function addClosure(userId, payload, ipAddress) {
  const facility = await requireAdminFacility(userId);
  if (new Date(payload.endAt) <= new Date(payload.startAt)) {
    throw ApiError.badRequest('endAt must be after startAt', null, 'INVALID_CLOSURE_RANGE');
  }
  const created = await db.transaction(async (trx) =>
    facilityRepo.createClosure(trx, facility.id, payload)
  );
  await writeAuditLog({
    actorUserId: userId,
    action: 'FACILITY_CLOSURE_ADD',
    entityType: 'facility_closures',
    entityId: created.id,
    metadata: { startAt: created.start_at, endAt: created.end_at },
    ipAddress,
  });
  return created;
}

async function removeClosure(userId, id, ipAddress) {
  const facility = await requireAdminFacility(userId);
  const removed = await db.transaction(async (trx) =>
    facilityRepo.deleteClosure(trx, facility.id, id)
  );
  if (!removed) throw ApiError.notFound('Closure not found', 'CLOSURE_NOT_FOUND');
  await writeAuditLog({
    actorUserId: userId,
    action: 'FACILITY_CLOSURE_REMOVE',
    entityType: 'facility_closures',
    entityId: id,
    metadata: {},
    ipAddress,
  });
  return { id, deleted: true };
}

module.exports = {
  registerFacility,
  getOwnFacility,
  updateOwnFacility,
  getOverview,
  listDepartments,
  createDepartment,
  updateDepartment,
  deactivateDepartment,
  listDoctors,
  addDoctor,
  getHours,
  setHours,
  listClosures,
  addClosure,
  removeClosure,
};
