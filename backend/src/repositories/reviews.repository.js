const db = require('../config/db');

async function findAppointmentForReview(appointmentId, trx = db) {
  return trx('appointments as a')
    .leftJoin('doctors as d', 'a.doctor_id', 'd.id')
    .select(
      'a.*',
      'd.user_id as doctor_user_id'
    )
    .where('a.id', appointmentId)
    .first();
}

async function findReviewByAppointmentId(appointmentId, trx = db) {
  return trx('reviews')
    .where('appointment_id', appointmentId)
    .first();
}

async function findReviewById(id, trx = db) {
  return trx('reviews as r')
    .leftJoin('appointments as a', 'r.appointment_id', 'a.id')
    .leftJoin('doctors as d', 'a.doctor_id', 'd.id')
    .select(
      'r.*',
      'a.doctor_id',
      'a.facility_id',
      'a.status as appointment_status',
      'd.user_id as doctor_user_id'
    )
    .where('r.id', id)
    .first();
}

async function createReview(trx, data) {
  const [created] = await trx('reviews')
    .insert({
      appointment_id: data.appointmentId,
      patient_id: data.patientId,
      rating: data.rating,
      comment: data.comment ?? null,
      editable_until: data.editableUntil,
    })
    .returning('*');

  return created;
}

async function updateReview(trx, id, patch) {
  const [updated] = await trx('reviews')
    .where('id', id)
    .update({
      ...patch,
      updated_at: trx.fn.now(),
    })
    .returning('*');

  return updated;
}

async function listReviews({ doctorId, facilityId, patientId, limit, offset }) {
  const query = db('reviews as r')
    .join('appointments as a', 'r.appointment_id', 'a.id')
    .leftJoin('doctors as d', 'a.doctor_id', 'd.id')
    .leftJoin('facilities as f', 'a.facility_id', 'f.id');

  if (doctorId) {
    query.where('a.doctor_id', doctorId);
  }
  if (facilityId) {
    query.where('a.facility_id', facilityId);
  }
  if (patientId) {
    query.where('r.patient_id', patientId);
  }

  const [{ count }] = await query.clone().count({ count: '*' });

  const items = await query
    .clone()
    .select(
      'r.*',
      'a.doctor_id',
      'a.facility_id',
      'd.first_name as doctor_first_name',
      'd.last_name as doctor_last_name',
      'f.name as facility_name'
    )
    .orderBy('r.created_at', 'desc')
    .limit(limit)
    .offset(offset);

  return { items, total: Number(count) || 0 };
}

module.exports = {
  findAppointmentForReview,
  findReviewByAppointmentId,
  findReviewById,
  createReview,
  updateReview,
  listReviews,
};