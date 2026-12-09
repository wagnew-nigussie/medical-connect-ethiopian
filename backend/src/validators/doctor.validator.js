const { body, param } = require('express-validator');

const idParamValidator = [param('id').isUUID().withMessage('id must be a valid UUID')];

const updateProfileValidator = [
  body('firstName').optional().isString().trim().notEmpty().isLength({ max: 120 }),
  body('lastName').optional().isString().trim().notEmpty().isLength({ max: 120 }),
  body('specialtyId').optional({ nullable: true }).isUUID(),
  body('licenseNo').optional({ nullable: true }).isString().trim().isLength({ max: 120 }),
  body('bio').optional({ nullable: true }).isString().trim().isLength({ max: 2000 }),
  body('email').optional({ nullable: true }).isEmail().normalizeEmail(),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ min: 7, max: 20 }),
];

const availabilityValidator = [
  body('facilityId').isUUID().withMessage('facilityId must be a valid UUID'),
  body('weekday').isInt({ min: 0, max: 6 }).withMessage('weekday must be 0..6'),
  body('startTime').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('startTime must be HH:MM'),
  body('endTime').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('endTime must be HH:MM'),
  body('slotMinutes').optional().isInt({ min: 5, max: 240 }),
];

const timeOffValidator = [
  body('startAt').isISO8601().withMessage('startAt must be a valid ISO timestamp'),
  body('endAt').isISO8601().withMessage('endAt must be a valid ISO timestamp'),
  body('reason').optional({ nullable: true }).isString().trim().isLength({ max: 500 }),
];

module.exports = {
  idParamValidator,
  updateProfileValidator,
  availabilityValidator,
  timeOffValidator,
};
