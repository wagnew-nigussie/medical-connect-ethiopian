const db = require('../config/db');

async function getDoctorAvailability(doctorId, weekday, facilityId) {
  const query = db('doctor_availability')
    .where('doctor_id', doctorId)
    .andWhere('weekday', weekday)
    .orderBy('start_time', 'asc');

  if (facilityId) {
    query.andWhere('facility_id', facilityId);
  }

  return query;
}

async function getDoctorTimeOffOverlapping(doctorId, rangeStart, rangeEnd) {
  return db('doctor_time_off')
    .where('doctor_id', doctorId)
    .andWhere('start_at', '<', rangeEnd)
    .andWhere('end_at', '>', rangeStart);
}

async function getBookedAppointmentsOverlapping(doctorId, rangeStart, rangeEnd, trx = db, excludeId = null) {
  const query = trx('appointments')
    .where('doctor_id', doctorId)
    .whereNotIn('status', ['cancelled', 'rejected', 'no_show', 'expired'])
    .andWhere('slot_start', '<', rangeEnd)
    .andWhere('slot_end', '>', rangeStart);

  if (excludeId) {
    query.andWhereNot('id', excludeId);
  }

  return query.select('id', 'slot_start', 'slot_end', 'status', 'facility_id');
}

async function findPatientIdByUserId(userId, trx = db) {
  const patient = await trx('patients')
    .select('user_id')
    .where('user_id', userId)
    .first();

  if (patient) return patient.user_id;

  const [created] = await trx('patients')
    .insert({
      user_id: userId,
      first_name: 'Patient',
      last_name: 'User',
    })
    .onConflict('user_id')
    .ignore()
    .returning('user_id');

  return created ? created.user_id : userId;
}

async function findDoctorById(doctorId, trx = db) {
  return trx('doctors')
    .select('id', 'user_id', 'first_name', 'last_name', 'specialty_id', 'verification_status')
    .where('id', doctorId)
    .first();
}

async function isDoctorLinkedToFacility(doctorId, facilityId, trx = db) {
  const row = await trx('doctor_facilities')
    .where('doctor_id', doctorId)
    .andWhere('facility_id', facilityId)
    .first();
  return Boolean(row);
}

async function createAppointmentWithHistory(trx, data, actorUserId) {
  const [appt] = await trx('appointments')
    .insert({
      patient_id: data.patientId,
      doctor_id: data.doctorId,
      facility_id: data.facilityId,
      slot_start: data.slotStart,
      slot_end: data.slotEnd,
      status: data.status || 'pending',
      reason_for_visit: data.reasonForVisit || null,
      reschedule_of: data.rescheduleOf || null,
      reschedule_count: data.rescheduleCount || 0,
    })
    .returning('*');

  await trx('appointment_status_history').insert({
    appointment_id: appt.id,
    from_status: null,
    to_status: appt.status,
    changed_by: actorUserId,
    reason: data.reasonForVisit || 'Appointment created',
  });

  return appt;
}

async function findAppointmentById(id, trx = db) {
  return trx('appointments as a')
    .leftJoin('doctors as d', 'a.doctor_id', 'd.id')
    .leftJoin('facilities as f', 'a.facility_id', 'f.id')
    .leftJoin('patients as p', 'a.patient_id', 'p.user_id')
    .select(
      'a.*',
      'd.user_id as doctor_user_id',
      'd.first_name as doctor_first_name',
      'd.last_name as doctor_last_name',
      'f.name as facility_name',
      'p.user_id as patient_user_id'
    )
    .where('a.id', id)
    .first();
}

async function listAppointments({ role, userId, status, limit, offset }) {
  const baseQuery = db('appointments as a')
    .leftJoin('doctors as d', 'a.doctor_id', 'd.id')
    .leftJoin('facilities as f', 'a.facility_id', 'f.id')
    .leftJoin('patients as p', 'a.patient_id', 'p.user_id');

  if (role === 'patient') {
    baseQuery.where('a.patient_id', userId);
  } else if (role === 'doctor') {
    const doctor = await db('doctors').select('id').where('user_id', userId).first();
    baseQuery.where('a.doctor_id', doctor ? doctor.id : '00000000-0000-0000-0000-000000000000');
  } else if (role === 'facility_admin') {
    const admin = await db('facility_administrators')
      .select('facility_id')
      .where('user_id', userId)
      .first();
    baseQuery.where(
      'a.facility_id',
      admin ? admin.facility_id : '00000000-0000-0000-0000-000000000000'
    );
  }

  if (status) {
    baseQuery.where('a.status', status);
  }

  const [{ count }] = await baseQuery.clone().count({ count: '*' });

  const items = await baseQuery
    .clone()
    .select(
      'a.*',
      'd.first_name as doctor_first_name',
      'd.last_name as doctor_last_name',
      'f.name as facility_name'
    )
    .orderBy('a.slot_start', 'desc')
    .limit(limit)
    .offset(offset);

  return { items, total: Number(count) || 0 };
}

async function updateAppointmentStatus(trx, id, patch, historyEntry) {
  const [updated] = await trx('appointments')
    .where('id', id)
    .update({
      ...patch,
      updated_at: trx.fn.now(),
    })
    .returning('*');

  await trx('appointment_status_history').insert({
    appointment_id: id,
    from_status: historyEntry.fromStatus,
    to_status: historyEntry.toStatus,
    changed_by: historyEntry.changedBy,
    reason: historyEntry.reason || null,
  });

  return updated;
}

module.exports = {
  getDoctorAvailability,
  getDoctorTimeOffOverlapping,
  getBookedAppointmentsOverlapping,
  findPatientIdByUserId,
  findDoctorById,
  isDoctorLinkedToFacility,
  createAppointmentWithHistory,
  findAppointmentById,
  listAppointments,
  updateAppointmentStatus,
};