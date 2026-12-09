const db = require('../config/db');

async function findByUserId(userId) {
  return db('doctors as d')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .select('d.*', 's.name as specialty_name')
    .where('d.user_id', userId)
    .first();
}

async function findById(id) {
  return db('doctors as d')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .select('d.*', 's.name as specialty_name')
    .where('d.id', id)
    .first();
}

async function listFacilities(doctorId) {
  return db('doctor_facilities as df')
    .join('facilities as f', 'df.facility_id', 'f.id')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .select('f.id', 'f.name', 'f.type', 'f.address', 'f.status', 'c.name as city_name')
    .where('df.doctor_id', doctorId)
    .orderBy('f.name', 'asc');
}

async function updateProfile(trx, doctorId, patch) {
  const [updated] = await trx('doctors')
    .where({ id: doctorId })
    .update({ ...patch, updated_at: trx.fn.now() })
    .returning('*');
  return updated;
}

async function isLinked(doctorId, facilityId) {
  const row = await db('doctor_facilities')
    .where({ doctor_id: doctorId, facility_id: facilityId })
    .first();
  return Boolean(row);
}

async function listAvailability(doctorId) {
  return db('doctor_availability as a')
    .join('facilities as f', 'a.facility_id', 'f.id')
    .select(
      'a.id',
      'a.doctor_id',
      'a.facility_id',
      'f.name as facility_name',
      'a.weekday',
      'a.start_time',
      'a.end_time',
      'a.slot_minutes'
    )
    .where('a.doctor_id', doctorId)
    .orderBy('a.weekday', 'asc')
    .orderBy('a.start_time', 'asc');
}

async function createAvailability(trx, doctorId, data) {
  const [created] = await trx('doctor_availability')
    .insert({
      doctor_id: doctorId,
      facility_id: data.facilityId,
      weekday: data.weekday,
      start_time: data.startTime,
      end_time: data.endTime,
      slot_minutes: data.slotMinutes || 30,
    })
    .returning('*');
  return created;
}

async function findAvailability(doctorId, id) {
  return db('doctor_availability').where({ doctor_id: doctorId, id }).first();
}

async function deleteAvailability(trx, doctorId, id) {
  return trx('doctor_availability').where({ doctor_id: doctorId, id }).del();
}

async function listTimeOff(doctorId) {
  return db('doctor_time_off')
    .where({ doctor_id: doctorId })
    .orderBy('start_at', 'asc');
}

async function createTimeOff(trx, doctorId, data) {
  const [created] = await trx('doctor_time_off')
    .insert({
      doctor_id: doctorId,
      start_at: data.startAt,
      end_at: data.endAt,
      reason: data.reason || null,
    })
    .returning('*');
  return created;
}

async function findTimeOff(doctorId, id) {
  return db('doctor_time_off').where({ doctor_id: doctorId, id }).first();
}

async function deleteTimeOff(trx, doctorId, id) {
  return trx('doctor_time_off').where({ doctor_id: doctorId, id }).del();
}

async function getOverview(doctorId) {
  const [pending, today, completed] = await Promise.all([
    db('appointments').where({ doctor_id: doctorId, status: 'pending' }).count('* as count').first(),
    db('appointments')
      .where({ doctor_id: doctorId })
      .andWhereRaw("slot_start::date = CURRENT_DATE")
      .count('* as count')
      .first(),
    db('appointments').where({ doctor_id: doctorId, status: 'completed' }).count('* as count').first(),
  ]);

  return {
    pendingRequests: Number(pending?.count || 0),
    todayAppointments: Number(today?.count || 0),
    completedAppointments: Number(completed?.count || 0),
  };
}

module.exports = {
  findByUserId,
  findById,
  listFacilities,
  updateProfile,
  isLinked,
  listAvailability,
  createAvailability,
  findAvailability,
  deleteAvailability,
  listTimeOff,
  createTimeOff,
  findTimeOff,
  deleteTimeOff,
  getOverview,
};
