const db = require('../config/db');
const ApiError = require('../utils/apiError');
const { parsePagination, buildPaginatedMeta } = require('../utils/pagination');
const apptRepo = require('../repositories/appointments.repository');
const { writeAuditLog } = require('../middleware/audit');

function parseTimeToMinutes(timeStr) {
  const [hh, mm] = String(timeStr).split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

function buildDayWindowUtc(dateStr) {
  const start = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) {
    throw ApiError.badRequest('Invalid date format; expected YYYY-MM-DD', null, 'INVALID_DATE');
  }
  const end = new Date(`${dateStr}T23:59:59.999Z`);
  return { start, end, weekday: start.getUTCDay() };
}

async function getAvailableSlots({ doctorId, facilityId, date }) {
  const doctor = await apptRepo.findDoctorById(doctorId);
  if (!doctor || doctor.verification_status !== 'verified') {
    throw ApiError.notFound('Verified doctor not found', 'DOCTOR_NOT_FOUND');
  }

  const { start, end, weekday } = buildDayWindowUtc(date);
  const windows = await apptRepo.getDoctorAvailability(doctorId, weekday, facilityId);
  if (!windows.length) {
    return [];
  }

  const [timeOffs, booked] = await Promise.all([
    apptRepo.getDoctorTimeOffOverlapping(doctorId, start.toISOString(), end.toISOString()),
    apptRepo.getBookedAppointmentsOverlapping(doctorId, start.toISOString(), end.toISOString()),
  ]);

  const slots = [];
  for (const win of windows) {
    const startMin = parseTimeToMinutes(win.start_time);
    const endMin = parseTimeToMinutes(win.end_time);
    const step = Number(win.slot_minutes) || 30;

    for (let m = startMin; m + step <= endMin; m += step) {
      const slotStart = new Date(start.getTime() + m * 60 * 1000);
      const slotEnd = new Date(start.getTime() + (m + step) * 60 * 1000);

      const blockedByTimeOff = timeOffs.some(
        (t) => new Date(t.start_at) < slotEnd && new Date(t.end_at) > slotStart
      );
      if (blockedByTimeOff) continue;

      const blockedByBooking = booked.some(
        (b) => new Date(b.slot_start) < slotEnd && new Date(b.slot_end) > slotStart
      );
      if (blockedByBooking) continue;

      slots.push({
        facility_id: win.facility_id,
        slot_start: slotStart.toISOString(),
        slot_end: slotEnd.toISOString(),
        slot_minutes: step,
      });
    }
  }

  return slots;
}

async function createAppointment(currentUser, payload, ipAddress) {
  const { doctorId, facilityId, slotStart, slotEnd, reasonForVisit } = payload;
  const startDate = new Date(slotStart);
  const endDate = new Date(slotEnd);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    throw ApiError.badRequest('slotEnd must be after slotStart', null, 'INVALID_SLOT_RANGE');
  }

  const doctor = await apptRepo.findDoctorById(doctorId);
  if (!doctor || doctor.verification_status !== 'verified') {
    throw ApiError.notFound('Verified doctor not found', 'DOCTOR_NOT_FOUND');
  }

  const linked = await apptRepo.isDoctorLinkedToFacility(doctorId, facilityId);
  if (!linked) {
    throw ApiError.badRequest('Doctor is not assigned to this facility', null, 'DOCTOR_FACILITY_MISMATCH');
  }

  const appt = await db.transaction(async (trx) => {
    await trx.raw('SELECT pg_advisory_xact_lock(hashtext(?))', [`appt:${doctorId}`]);

    const overlaps = await apptRepo.getBookedAppointmentsOverlapping(
      doctorId,
      startDate.toISOString(),
      endDate.toISOString(),
      trx
    );
    if (overlaps.length > 0) {
      throw ApiError.conflict('Requested time slot is already booked', 'SLOT_CONFLICT');
    }

    const patientId = await apptRepo.findPatientIdByUserId(currentUser.id, trx);

    return apptRepo.createAppointmentWithHistory(
      trx,
      {
        patientId,
        doctorId,
        facilityId,
        slotStart: startDate.toISOString(),
        slotEnd: endDate.toISOString(),
        status: 'pending',
        reasonForVisit,
      },
      currentUser.id
    );
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_CREATE',
    entityType: 'appointments',
    entityId: appt.id,
    metadata: { doctorId, facilityId, slotStart: appt.slot_start },
    ipAddress,
  });

  return appt;
}

async function listAppointments(currentUser, query) {
  const pagination = parsePagination(query);
  const { items, total } = await apptRepo.listAppointments({
    role: currentUser.role,
    userId: currentUser.id,
    status: query.status,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function isFacilityAdminFor(user, facilityId) {
  if (user.role !== 'facility_admin') return false;
  const row = await db('facility_administrators')
    .where({ user_id: user.id, facility_id: facilityId })
    .first();
  return Boolean(row);
}

async function assertParticipant(currentUser, appt) {
  if (currentUser.role === 'sysadmin') return;
  const isPatient = appt.patient_user_id === currentUser.id;
  const isDoctor = appt.doctor_user_id === currentUser.id;
  const isFacilityAdmin = await isFacilityAdminFor(currentUser, appt.facility_id);
  if (!isPatient && !isDoctor && !isFacilityAdmin) {
    throw ApiError.forbidden('You do not have access to this appointment', 'FORBIDDEN_APPOINTMENT');
  }
}

async function assertCanDecide(currentUser, appt) {
  if (currentUser.role === 'sysadmin') return;
  if (currentUser.role === 'doctor' && appt.doctor_user_id === currentUser.id) return;
  if (await isFacilityAdminFor(currentUser, appt.facility_id)) return;
  throw ApiError.forbidden('Only the assigned doctor or facility administrator can decide this appointment', 'FORBIDDEN_ACTION');
}

async function getAppointmentById(currentUser, id) {
  const appt = await apptRepo.findAppointmentById(id);
  if (!appt) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  await assertParticipant(currentUser, appt);
  return appt;
}

async function confirmAppointment(currentUser, id, ipAddress) {
  const appt = await apptRepo.findAppointmentById(id);
  if (!appt) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  await assertCanDecide(currentUser, appt);
  if (appt.status !== 'pending') {
    throw ApiError.conflict(`Cannot approve appointment in ${appt.status} state`, 'INVALID_TRANSITION');
  }
  const updated = await db.transaction(async (trx) =>
    apptRepo.updateAppointmentStatus(
      trx,
      id,
      {
        status: 'approved',
        decided_at: trx.fn.now(),
        decided_by: currentUser.id,
      },
      {
        fromStatus: appt.status,
        toStatus: 'approved',
        changedBy: currentUser.id,
        reason: 'Approved by doctor',
      }
    )
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_CONFIRM',
    entityType: 'appointments',
    entityId: id,
    ipAddress,
  });

  return updated;
}

async function rejectAppointment(currentUser, id, reason, ipAddress) {
  const appt = await apptRepo.findAppointmentById(id);
  if (!appt) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  await assertCanDecide(currentUser, appt);
  if (appt.status !== 'pending') {
    throw ApiError.conflict(`Cannot reject appointment in ${appt.status} state`, 'INVALID_TRANSITION');
  }

  const updated = await db.transaction(async (trx) =>
    apptRepo.updateAppointmentStatus(
      trx,
      id,
      {
        status: 'rejected',
        rejection_reason: reason || null,
        decided_at: trx.fn.now(),
        decided_by: currentUser.id,
      },
      {
        fromStatus: appt.status,
        toStatus: 'rejected',
        changedBy: currentUser.id,
        reason: reason || 'Rejected by doctor',
      }
    )
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_REJECT',
    entityType: 'appointments',
    entityId: id,
    metadata: { reason: reason || null },
    ipAddress,
  });

  return updated;
}

async function cancelAppointment(currentUser, id, reason, ipAddress) {
  const appt = await apptRepo.findAppointmentById(id);
  if (!appt) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  assertParticipant(currentUser, appt);

  if (['cancelled', 'rejected', 'completed', 'expired', 'no_show'].includes(appt.status)) {
    throw ApiError.conflict(`Cannot cancel appointment in ${appt.status} state`, 'INVALID_TRANSITION');
  }

  const updated = await db.transaction(async (trx) =>
    apptRepo.updateAppointmentStatus(
      trx,
      id,
      {
        status: 'cancelled',
        cancellation_reason: reason || null,
        cancelled_by_reason_text: reason || null,
      },
      {
        fromStatus: appt.status,
        toStatus: 'cancelled',
        changedBy: currentUser.id,
        reason: reason || 'Cancelled',
      }
    )
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_CANCEL',
    entityType: 'appointments',
    entityId: id,
    metadata: { reason: reason || null },
    ipAddress,
  });

  return updated;
}

async function completeAppointment(currentUser, id, ipAddress) {
  const appt = await apptRepo.findAppointmentById(id);
  if (!appt) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  await assertCanDecide(currentUser, appt);
  if (appt.status !== 'approved') {
    throw ApiError.conflict(`Cannot complete appointment in ${appt.status} state`, 'INVALID_TRANSITION');
  }

  const updated = await db.transaction(async (trx) =>
    apptRepo.updateAppointmentStatus(
      trx,
      id,
      {
        status: 'completed',
        completed_at: trx.fn.now(),
      },
      {
        fromStatus: appt.status,
        toStatus: 'completed',
        changedBy: currentUser.id,
        reason: 'Completed by doctor',
      }
    )
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_COMPLETE',
    entityType: 'appointments',
    entityId: id,
    ipAddress,
  });

  return updated;
}

async function markNoShow(currentUser, id, ipAddress) {
  const appt = await apptRepo.findAppointmentById(id);
  if (!appt) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  await assertCanDecide(currentUser, appt);
  if (appt.status !== 'approved') {
    throw ApiError.conflict(`Cannot mark no-show in ${appt.status} state`, 'INVALID_TRANSITION');
  }

  const updated = await db.transaction(async (trx) =>
    apptRepo.updateAppointmentStatus(
      trx,
      id,
      { status: 'no_show' },
      {
        fromStatus: appt.status,
        toStatus: 'no_show',
        changedBy: currentUser.id,
        reason: 'Marked no-show by doctor',
      }
    )
  );

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_NO_SHOW',
    entityType: 'appointments',
    entityId: id,
    ipAddress,
  });

  return updated;
}

async function rescheduleAppointment(currentUser, id, payload, ipAddress) {
  const existing = await apptRepo.findAppointmentById(id);
  if (!existing) {
    throw ApiError.notFound('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  assertParticipant(currentUser, existing);

  if (!['pending', 'approved'].includes(existing.status)) {
    throw ApiError.conflict(`Cannot reschedule appointment in ${existing.status} state`, 'INVALID_TRANSITION');
  }

  const startDate = new Date(payload.slotStart);
  const endDate = new Date(payload.slotEnd);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    throw ApiError.badRequest('slotEnd must be after slotStart', null, 'INVALID_SLOT_RANGE');
  }

  const targetFacilityId = payload.facilityId || existing.facility_id;
  const linked = await apptRepo.isDoctorLinkedToFacility(existing.doctor_id, targetFacilityId);
  if (!linked) {
    throw ApiError.badRequest('Doctor is not assigned to this facility', null, 'DOCTOR_FACILITY_MISMATCH');
  }

  const result = await db.transaction(async (trx) => {
    await trx.raw('SELECT pg_advisory_xact_lock(hashtext(?))', [`appt:${existing.doctor_id}`]);

    const overlaps = await apptRepo.getBookedAppointmentsOverlapping(
      existing.doctor_id,
      startDate.toISOString(),
      endDate.toISOString(),
      trx,
      existing.id
    );
    if (overlaps.length > 0) {
      throw ApiError.conflict('Requested reschedule slot is already booked', 'SLOT_CONFLICT');
    }

    await apptRepo.updateAppointmentStatus(
      trx,
      existing.id,
      {
        status: 'cancelled',
        cancellation_reason: payload.reason || 'Rescheduled',
        cancelled_by_reason_text: payload.reason || 'Rescheduled',
      },
      {
        fromStatus: existing.status,
        toStatus: 'cancelled',
        changedBy: currentUser.id,
        reason: payload.reason || 'Rescheduled to new slot',
      }
    );

    const nextAppt = await apptRepo.createAppointmentWithHistory(
      trx,
      {
        patientId: existing.patient_id,
        doctorId: existing.doctor_id,
        facilityId: targetFacilityId,
        slotStart: startDate.toISOString(),
        slotEnd: endDate.toISOString(),
        status: 'pending',
        reasonForVisit: payload.reasonForVisit || existing.reason_for_visit,
        rescheduleOf: existing.id,
        rescheduleCount: (Number(existing.reschedule_count) || 0) + 1,
      },
      currentUser.id
    );

    return nextAppt;
  });

  await writeAuditLog({
    actorUserId: currentUser.id,
    action: 'APPOINTMENT_RESCHEDULE',
    entityType: 'appointments',
    entityId: result.id,
    metadata: { previousAppointmentId: existing.id, slotStart: result.slot_start },
    ipAddress,
  });

  return result;
}

module.exports = {
  getAvailableSlots,
  createAppointment,
  listAppointments,
  getAppointmentById,
  confirmAppointment,
  rejectAppointment,
  cancelAppointment,
  completeAppointment,
  markNoShow,
  rescheduleAppointment,
};