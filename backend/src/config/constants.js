const ROLES = Object.freeze({
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  FACILITY_ADMIN: 'facility_admin',
  SYS_ADMIN: 'sys_admin',
});

const APPOINTMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show',
  EXPIRED: 'expired',
});

const ACTIVE_APPOINTMENT_STATUSES = Object.freeze([
  APPOINTMENT_STATUS.PENDING,
  APPOINTMENT_STATUS.APPROVED,
]);

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;
const MIN_REJECTION_REASON_LENGTH = 5;
const MAX_RESCHEDULES = 2;

module.exports = {
  ROLES,
  APPOINTMENT_STATUS,
  ACTIVE_APPOINTMENT_STATUSES,
  MAX_FAILED_LOGINS,
  LOCKOUT_MINUTES,
  MIN_REJECTION_REASON_LENGTH,
  MAX_RESCHEDULES,
};