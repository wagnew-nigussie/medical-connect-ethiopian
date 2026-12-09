const db = require('../config/db');

async function getOverviewCounts() {
  const [usersCount, doctorsCount, facilitiesCount, appointmentsCount, complaintsCount] =
    await Promise.all([
      db('users').count('* as count').first(),
      db('doctors').count('* as count').first(),
      db('facilities').count('* as count').first(),
      db('appointments').count('* as count').first(),
      db('complaints').count('* as count').first(),
    ]);

  return {
    users: Number(usersCount?.count || 0),
    doctors: Number(doctorsCount?.count || 0),
    facilities: Number(facilitiesCount?.count || 0),
    appointments: Number(appointmentsCount?.count || 0),
    complaints: Number(complaintsCount?.count || 0),
  };
}

async function listUsers({ role, status, limit, offset }) {
  const baseQuery = db('users').select(
    'id',
    'phone',
    'email',
    'role',
    'status',
    'failed_attempts',
    'locked_until',
    'created_at',
    'updated_at'
  );

  if (role) baseQuery.where('role', role);
  if (status) baseQuery.where('status', status);

  const countRow = await baseQuery.clone().clearSelect().count('* as total').first();
  const items = await baseQuery.orderBy('created_at', 'desc').limit(limit).offset(offset);

  return { items, total: Number(countRow?.total || 0) };
}

async function findUserById(id, trx = db) {
  return trx('users')
    .select('id', 'phone', 'email', 'role', 'status', 'created_at', 'updated_at')
    .where({ id })
    .first();
}

async function updateUserStatus(trx, id, status) {
  const [updated] = await trx('users')
    .where({ id })
    .update({ status, updated_at: trx.fn.now() })
    .returning(['id', 'phone', 'email', 'role', 'status', 'updated_at']);
  return updated;
}

async function findDoctorById(id, trx = db) {
  return trx('doctors').where({ id }).first();
}

async function updateDoctorVerification(trx, id, { status, adminId }) {
  const [updated] = await trx('doctors')
    .where({ id })
    .update({
      verification_status: status,
      verified_at: status === 'verified' ? trx.fn.now() : null,
      verified_by: status === 'verified' ? adminId : null,
      updated_at: trx.fn.now(),
    })
    .returning('*');
  return updated;
}

async function findFacilityById(id, trx = db) {
  return trx('facilities').where({ id }).first();
}

async function listFacilities({ status, limit, offset }) {
  const base = db('facilities as f')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .select(
      'f.id',
      'f.name',
      'f.type',
      'f.address',
      'f.phone',
      'f.status',
      'f.created_at',
      'c.name as city_name'
    );

  if (status) base.where('f.status', status);
  const countRow = await base.clone().clearSelect().count('* as total').first();
  const items = await base.orderBy('f.created_at', 'desc').limit(limit).offset(offset);
  return { items, total: Number(countRow?.total || 0) };
}

async function listDoctors({ status, limit, offset }) {
  const base = db('doctors as d')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .leftJoin('users as u', 'd.user_id', 'u.id')
    .select(
      'd.id',
      'd.first_name',
      'd.last_name',
      'd.license_no',
      'd.verification_status',
      'd.created_at',
      's.name as specialty_name',
      'u.phone',
      'u.email'
    );

  if (status) base.where('d.verification_status', status);
  const countRow = await base.clone().clearSelect().count('* as total').first();
  const items = await base.orderBy('d.created_at', 'desc').limit(limit).offset(offset);
  return { items, total: Number(countRow?.total || 0) };
}

async function createRegion(name) {
  const [created] = await db('regions').insert({ name }).returning('*');
  return created;
}

async function createCity({ name, regionId }) {
  const [created] = await db('cities')
    .insert({ name, region_id: regionId })
    .returning('*');
  return created;
}

async function createSpecialty(name) {
  const [created] = await db('specialties').insert({ name }).returning('*');
  return created;
}

async function listAuditLogs({ limit, offset }) {
  const base = db('audit_logs as l')
    .leftJoin('users as u', 'l.actor_id', 'u.id')
    .select('l.*', 'u.phone as actor_phone', 'u.role as actor_role');
  const countRow = await base.clone().clearSelect().count('* as total').first();
  const items = await base.orderBy('l.created_at', 'desc').limit(limit).offset(offset);
  return { items, total: Number(countRow?.total || 0) };
}

async function updateFacilityVerification(trx, id, { status, adminId }) {
  const [updated] = await trx('facilities')
    .where({ id })
    .update({
      status,
      verified_at: status === 'verified' ? trx.fn.now() : null,
      verified_by: status === 'verified' ? adminId : null,
      updated_at: trx.fn.now(),
    })
    .returning('*');
  return updated;
}

module.exports = {
  getOverviewCounts,
  listUsers,
  findUserById,
  updateUserStatus,
  findDoctorById,
  updateDoctorVerification,
  findFacilityById,
  updateFacilityVerification,
  listFacilities,
  listDoctors,
  createRegion,
  createCity,
  createSpecialty,
  listAuditLogs,
};