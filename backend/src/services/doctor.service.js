const db = require('../config/db');
const ApiError = require('../utils/apiError');
const doctorRepo = require('../repositories/doctor.repository');
const authRepo = require('../repositories/auth.repository');
const { writeAuditLog } = require('../middleware/audit');

async function requireDoctor(userId) {
  const doctor = await doctorRepo.findByUserId(userId);
  if (!doctor) {
    throw ApiError.notFound('No doctor profile is linked to this account', 'DOCTOR_NOT_FOUND');
  }
  return doctor;
}

async function getProfile(userId) {
  const doctor = await requireDoctor(userId);
  const facilities = await doctorRepo.listFacilities(doctor.id);
  return { ...doctor, facilities };
}

async function updateProfile(userId, payload, ipAddress) {
  const doctor = await requireDoctor(userId);

  const patch = {};
  if (payload.firstName !== undefined) patch.first_name = payload.firstName;
  if (payload.lastName !== undefined) patch.last_name = payload.lastName;
  if (payload.specialtyId !== undefined) patch.specialty_id = payload.specialtyId || null;
  if (payload.licenseNo !== undefined) patch.license_no = payload.licenseNo || null;
  if (payload.bio !== undefined) patch.bio = payload.bio || null;

  if (Object.keys(patch).length === 0 && payload.email === undefined && payload.phone === undefined) {
    throw ApiError.badRequest('At least one profile field is required', null, 'EMPTY_UPDATE');
  }

  await db.transaction(async (trx) => {
    if (Object.keys(patch).length) {
      await doctorRepo.updateProfile(trx, doctor.id, patch);
    }
    if (payload.email !== undefined || payload.phone !== undefined) {
      const userPatch = {};
      if (payload.email !== undefined) userPatch.email = payload.email || null;
      if (payload.phone !== undefined) userPatch.phone = payload.phone || null;
      if (Object.keys(userPatch).length) {
        await trx('users')
          .where({ id: userId })
          .update({ ...userPatch, updated_at: trx.fn.now() });
      }
    }
  });

  await writeAuditLog({
    actorUserId: userId,
    action: 'DOCTOR_PROFILE_UPDATE',
    entityType: 'doctors',
    entityId: doctor.id,
    metadata: { fields: Object.keys(payload) },
    ipAddress,
  });

  return getProfile(userId);
}

async function getOverview(userId) {
  const doctor = await requireDoctor(userId);
  return doctorRepo.getOverview(doctor.id);
}

async function listAvailability(userId) {
  const doctor = await requireDoctor(userId);
  return doctorRepo.listAvailability(doctor.id);
}

async function addAvailability(userId, payload, ipAddress) {
  const doctor = await requireDoctor(userId);
  const linked = await doctorRepo.isLinked(doctor.id, payload.facilityId);
  if (!linked) {
    throw ApiError.badRequest('Doctor is not assigned to this facility', null, 'DOCTOR_FACILITY_MISMATCH');
  }
  if (payload.endTime <= payload.startTime) {
    throw ApiError.badRequest('endTime must be after startTime', null, 'INVALID_HOURS_RANGE');
  }

  const created = await db.transaction(async (trx) =>
    doctorRepo.createAvailability(trx, doctor.id, payload)
  );

  await writeAuditLog({
    actorUserId: userId,
    action: 'DOCTOR_AVAILABILITY_ADD',
    entityType: 'doctor_availability',
    entityId: created.id,
    metadata: { weekday: created.weekday },
    ipAddress,
  });

  return created;
}

async function removeAvailability(userId, id, ipAddress) {
  const doctor = await requireDoctor(userId);
  const existing = await doctorRepo.findAvailability(doctor.id, id);
  if (!existing) throw ApiError.notFound('Availability window not found', 'AVAILABILITY_NOT_FOUND');

  await db.transaction(async (trx) => doctorRepo.deleteAvailability(trx, doctor.id, id));
  await writeAuditLog({
    actorUserId: userId,
    action: 'DOCTOR_AVAILABILITY_REMOVE',
    entityType: 'doctor_availability',
    entityId: id,
    metadata: {},
    ipAddress,
  });
  return { id, deleted: true };
}

async function listTimeOff(userId) {
  const doctor = await requireDoctor(userId);
  return doctorRepo.listTimeOff(doctor.id);
}

async function addTimeOff(userId, payload, ipAddress) {
  const doctor = await requireDoctor(userId);
  if (new Date(payload.endAt) <= new Date(payload.startAt)) {
    throw ApiError.badRequest('endAt must be after startAt', null, 'INVALID_TIME_OFF_RANGE');
  }
  const created = await db.transaction(async (trx) =>
    doctorRepo.createTimeOff(trx, doctor.id, payload)
  );
  await writeAuditLog({
    actorUserId: userId,
    action: 'DOCTOR_TIME_OFF_ADD',
    entityType: 'doctor_time_off',
    entityId: created.id,
    metadata: { startAt: created.start_at, endAt: created.end_at },
    ipAddress,
  });
  return created;
}

async function removeTimeOff(userId, id, ipAddress) {
  const doctor = await requireDoctor(userId);
  const existing = await doctorRepo.findTimeOff(doctor.id, id);
  if (!existing) throw ApiError.notFound('Time-off entry not found', 'TIME_OFF_NOT_FOUND');

  await db.transaction(async (trx) => doctorRepo.deleteTimeOff(trx, doctor.id, id));
  await writeAuditLog({
    actorUserId: userId,
    action: 'DOCTOR_TIME_OFF_REMOVE',
    entityType: 'doctor_time_off',
    entityId: id,
    metadata: {},
    ipAddress,
  });
  return { id, deleted: true };
}

module.exports = {
  getProfile,
  updateProfile,
  getOverview,
  listAvailability,
  addAvailability,
  removeAvailability,
  listTimeOff,
  addTimeOff,
  removeTimeOff,
};
