const db = require('../config/db');
const ApiError = require('../utils/apiError');
const { parsePagination, buildPaginatedMeta } = require('../utils/pagination');
const reviewsRepo = require('../repositories/reviews.repository');
const { writeAuditLog } = require('../middleware/audit');

const EDIT_WINDOW_DAYS = 7;

async function createReview(currentUser, payload, ipAddress) {
  const { appointmentId, rating, comment } = payload;

  const review = await db.transaction(async (trx) => {
    const appt = await reviewsRepo.findAppointmentForReview(appointmentId, trx);
    if (!appt) {
      throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
    }

    if (currentUser.role !== 'sysadmin' && appt.patient_id !== currentUser.id) {
      throw ApiError.forbidden('Only the appointment patient can submit a review', 'FORBIDDEN_REVIEW');
    }

    if (appt.status !== 'completed') {
      throw ApiError.conflict('Reviews can only be submitted for completed appointments', 'INVALID_APPOINTMENT_STATE');
    }

    const existing = await reviewsRepo.findReviewByAppointmentId(appointmentId, trx);
    if (existing) {
      throw ApiError.conflict('A review already exists for this appointment', 'DUPLICATE_REVIEW');
    }

    const editableUntil = new Date(Date.now() + EDIT_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

    return reviewsRepo.createReview(trx, {
      appointmentId,
      patientId: appt.patient_id,
      rating,
      comment,
      editableUntil,
    });
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'REVIEW_CREATE',
    entityType: 'reviews',
    entityId: review.id,
    metadata: { appointmentId, rating: review.rating },
    ipAddress,
  });

  return review;
}

async function listReviews(query) {
  const pagination = parsePagination(query);
  const { items, total } = await reviewsRepo.listReviews({
    doctorId: query.doctorId,
    facilityId: query.facilityId,
    patientId: query.patientId,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function getReviewById(id) {
  const review = await reviewsRepo.findReviewById(id);
  if (!review) {
    throw ApiError.notFound('Review not found', 'REVIEW_NOT_FOUND');
  }
  return review;
}

async function updateReview(currentUser, id, payload, ipAddress) {
  const existing = await reviewsRepo.findReviewById(id);
  if (!existing) {
    throw ApiError.notFound('Review not found', 'REVIEW_NOT_FOUND');
  }

  if (currentUser.role !== 'sysadmin' && existing.patient_id !== currentUser.id) {
    throw ApiError.forbidden('You can only edit your own review', 'FORBIDDEN_REVIEW');
  }

  if (currentUser.role !== 'sysadmin' && new Date(existing.editable_until) <= new Date()) {
    throw ApiError.conflict('Review edit window has expired', 'REVIEW_EDIT_EXPIRED');
  }

  const patch = {};
  if (payload.rating !== undefined) patch.rating = payload.rating;
  if (payload.comment !== undefined) patch.comment = payload.comment;

  const updated = await db.transaction(async (trx) => reviewsRepo.updateReview(trx, id, patch));

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'REVIEW_UPDATE',
    entityType: 'reviews',
    entityId: id,
    metadata: patch,
    ipAddress,
  });

  return updated;
}

module.exports = {
  createReview,
  listReviews,
  getReviewById,
  updateReview,
};