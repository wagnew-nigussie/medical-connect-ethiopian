const { body, param, query } = require('express-validator');

const appointmentIdParamValidator = [
  param('id')
    .isUUID()
    .withMessage('id must be a valid UUID'),
];

const slotsQueryValidator = [
  query('doctorId')
    .isUUID()
    .withMessage('doctorId must be a valid UUID'),
  query('facilityId')
    .optional()
    .isUUID()
    .withMessage('facilityId must be a valid UUID'),
  query('date')
    .isISO8601({ strict: true })
    .withMessage('date must be in YYYY-MM-DD format'),
];

const createAppointmentValidator = [
  body('doctorId')
    .isUUID()
    .withMessage('doctorId must be a valid UUID'),
  body('facilityId')
    .isUUID()
    .withMessage('facilityId must be a valid UUID'),
  body('slotStart')
    .isISO8601()
    .withMessage('slotStart must be a valid ISO-8601 timestamp'),
  body('slotEnd')
    .isISO8601()
    .withMessage('slotEnd must be a valid ISO-8601 timestamp'),
  body('reasonForVisit')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 }),
];

const reasonBodyValidator = [
  ...appointmentIdParamValidator,
  body('reason')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 }),
];

const rescheduleAppointmentValidator = [
  ...appointmentIdParamValidator,
  body('facilityId')
    .optional()
    .isUUID()
    .withMessage('facilityId must be a valid UUID'),
  body('slotStart')
    .isISO8601()
    .withMessage('slotStart must be a valid ISO-8601 timestamp'),
  body('slotEnd')
    .isISO8601()
    .withMessage('slotEnd must be a valid ISO-8601 timestamp'),
  body('reasonForVisit')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 }),
  body('reason')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 }),
];

const listAppointmentsValidator = [
  query('status')
    .optional()
    .isIn(['pending', 'approved', 'rejected', 'cancelled', 'completed', 'no_show', 'expired'])
    .withMessage('Invalid status filter'),
  query('page')
    .optional()
    .isInt({ min: 1 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }),
];

module.exports = {
  appointmentIdParamValidator,
  slotsQueryValidator,
  createAppointmentValidator,
  reasonBodyValidator,
  rescheduleAppointmentValidator,
  listAppointmentsValidator,
};