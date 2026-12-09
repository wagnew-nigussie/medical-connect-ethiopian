const db = require('../config/db');

async function findFacilityByAdmin(userId, trx = db) {
  return trx('facility_administrators as fa')
    .join('facilities as f', 'fa.facility_id', 'f.id')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .leftJoin('regions as r', 'c.region_id', 'r.id')
    .select('f.*', 'c.name as city_name', 'r.name as region_name')
    .where('fa.user_id', userId)
    .first();
}

async function findFacilityById(id, trx = db) {
  return trx('facilities as f')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .leftJoin('regions as r', 'c.region_id', 'r.id')
    .select('f.*', 'c.name as city_name', 'r.name as region_name')
    .where('f.id', id)
    .first();
}

async function createFacility(trx, data) {
  const [facility] = await trx('facilities')
    .insert({
      name: data.name,
      type: data.type,
      city_id: data.cityId,
      address: data.address,
      phone: data.phone || null,
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      description: data.description || null,
      status: 'pending',
      created_by: data.createdBy || null,
    })
    .returning('*');
  return facility;
}

async function linkAdministrator(trx, userId, facilityId) {
  const [row] = await trx('facility_administrators')
    .insert({ user_id: userId, facility_id: facilityId })
    .returning('*');
  return row;
}

async function updateFacility(trx, id, patch) {
  const [updated] = await trx('facilities')
    .where({ id })
    .update({ ...patch, updated_at: trx.fn.now() })
    .returning('*');
  return updated;
}

async function getOverview(facilityId) {
  const [pending, approved, doctors, departments, upcomingClosures] = await Promise.all([
    db('appointments').where({ facility_id: facilityId, status: 'pending' }).count('* as count').first(),
    db('appointments').where({ facility_id: facilityId, status: 'approved' }).count('* as count').first(),
    db('doctor_facilities').where({ facility_id: facilityId }).count('* as count').first(),
    db('departments').where({ facility_id: facilityId, is_active: true }).count('* as count').first(),
    db('facility_closures')
      .where({ facility_id: facilityId })
      .andWhere('end_at', '>', db.fn.now())
      .count('* as count')
      .first(),
  ]);

  return {
    pendingAppointments: Number(pending?.count || 0),
    approvedAppointments: Number(approved?.count || 0),
    doctors: Number(doctors?.count || 0),
    departments: Number(departments?.count || 0),
    upcomingClosures: Number(upcomingClosures?.count || 0),
  };
}

async function listDepartments(facilityId, { includeInactive = false } = {}) {
  const query = db('departments').where({ facility_id: facilityId }).orderBy('name', 'asc');
  if (!includeInactive) query.where({ is_active: true });
  return query;
}

async function findDepartment(facilityId, id) {
  return db('departments').where({ facility_id: facilityId, id }).first();
}

async function createDepartment(trx, facilityId, { name, description }) {
  const [created] = await trx('departments')
    .insert({ facility_id: facilityId, name, description: description || null })
    .returning('*');
  return created;
}

async function updateDepartment(trx, facilityId, id, patch) {
  const [updated] = await trx('departments')
    .where({ facility_id: facilityId, id })
    .update({ ...patch, updated_at: trx.fn.now() })
    .returning('*');
  return updated;
}

async function listDoctors(facilityId) {
  return db('doctor_facilities as df')
    .join('doctors as d', 'df.doctor_id', 'd.id')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .select(
      'd.id',
      'd.user_id',
      'd.first_name',
      'd.last_name',
      'd.specialty_id',
      's.name as specialty_name',
      'd.license_no',
      'd.bio',
      'd.verification_status',
      'd.created_at'
    )
    .where('df.facility_id', facilityId)
    .orderBy('d.last_name', 'asc')
    .orderBy('d.first_name', 'asc');
}

async function findDoctorInFacility(facilityId, doctorId) {
  return db('doctor_facilities as df')
    .join('doctors as d', 'df.doctor_id', 'd.id')
    .where({ 'df.facility_id': facilityId, 'd.id': doctorId })
    .select('d.*')
    .first();
}

async function linkDoctor(trx, facilityId, doctorId) {
  await trx('doctor_facilities')
    .insert({ doctor_id: doctorId, facility_id: facilityId })
    .onConflict(['doctor_id', 'facility_id'])
    .ignore();
}

async function listHours(facilityId) {
  return db('facility_hours').where({ facility_id: facilityId }).orderBy('weekday', 'asc');
}

async function replaceHours(trx, facilityId, hours) {
  await trx('facility_hours').where({ facility_id: facilityId }).del();
  if (hours.length) {
    await trx('facility_hours').insert(
      hours.map((h) => ({
        facility_id: facilityId,
        weekday: h.weekday,
        open_time: h.openTime,
        close_time: h.closeTime,
        is_closed: Boolean(h.isClosed),
      }))
    );
  }
  return listHours(facilityId);
}

async function listClosures(facilityId) {
  return db('facility_closures')
    .where({ facility_id: facilityId })
    .orderBy('start_at', 'asc');
}

async function createClosure(trx, facilityId, { startAt, endAt, reason }) {
  const [created] = await trx('facility_closures')
    .insert({ facility_id: facilityId, start_at: startAt, end_at: endAt, reason: reason || null })
    .returning('*');
  return created;
}

async function deleteClosure(trx, facilityId, id) {
  return trx('facility_closures').where({ facility_id: facilityId, id }).del();
}

module.exports = {
  findFacilityByAdmin,
  findFacilityById,
  createFacility,
  linkAdministrator,
  updateFacility,
  getOverview,
  listDepartments,
  findDepartment,
  createDepartment,
  updateDepartment,
  listDoctors,
  findDoctorInFacility,
  linkDoctor,
  listHours,
  replaceHours,
  listClosures,
  createClosure,
  deleteClosure,
};
