const { body, param, query } = require('express-validator');

const FACILITY_TYPES = ['hospital', 'clinic', 'health_center'];

const registerFacilityValidator = [
  body('name').isString().trim().notEmpty().isLength({ max: 200 }),
  body('type').isIn(FACILITY_TYPES).withMessage(`type must be one of: ${FACILITY_TYPES.join(', ')}`),
  body('cityId').isUUID().withMessage('cityId must be a valid UUID'),
  body('address').isString().trim().notEmpty().isLength({ max: 300 }),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ max: 30 }),
  body('lat').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('lng').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  body('admin').optional().isObject(),
  body('admin.fullName').optional().isString().trim().isLength({ max: 200 }),
  body('admin.phone').optional({ nullable: true }).isString().trim().isLength({ max: 20 }),
  body('admin.email').optional({ nullable: true }).isEmail().normalizeEmail(),
  body('admin.password').optional().isString().isLength({ min: 8, max: 128 }),
];

const updateFacilityValidator = [
  body('name').optional().isString().trim().notEmpty().isLength({ max: 200 }),
  body('type').optional().isIn(FACILITY_TYPES),
  body('cityId').optional().isUUID(),
  body('address').optional().isString().trim().notEmpty().isLength({ max: 300 }),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ max: 30 }),
  body('lat').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('lng').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 2000 }),
];

const departmentIdValidator = [param('id').isUUID().withMessage('id must be a valid UUID')];

const createDepartmentValidator = [
  body('name').isString().trim().notEmpty().isLength({ max: 150 }),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 1000 }),
];

const updateDepartmentValidator = [
  ...departmentIdValidator,
  body('name').optional().isString().trim().notEmpty().isLength({ max: 150 }),
  body('description').optional({ nullable: true }).isString().trim().isLength({ max: 1000 }),
  body('isActive').optional().isBoolean(),
];

const addDoctorValidator = [
  body('firstName').isString().trim().notEmpty().isLength({ max: 120 }),
  body('lastName').isString().trim().notEmpty().isLength({ max: 120 }),
  body('phone').optional({ nullable: true }).isString().trim().isLength({ max: 20 }),
  body('email').optional({ nullable: true }).isEmail().normalizeEmail(),
  body('password').optional().isString().isLength({ min: 8, max: 128 }),
  body('specialtyId').optional({ nullable: true }).isUUID(),
  body('licenseNo').optional({ nullable: true }).isString().trim().isLength({ max: 120 }),
  body('bio').optional({ nullable: true }).isString().trim().isLength({ max: 2000 }),
];

const hoursValidator = [
  body('hours').isArray({ max: 7 }).withMessage('hours must be an array of at most 7 entries'),
  body('hours.*.weekday').isInt({ min: 0, max: 6 }),
  body('hours.*.openTime').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('openTime must be HH:MM'),
  body('hours.*.closeTime').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('closeTime must be HH:MM'),
  body('hours.*.isClosed').optional().isBoolean(),
];

const closureIdValidator = [param('id').isUUID().withMessage('id must be a valid UUID')];

const createClosureValidator = [
  body('startAt').isISO8601().withMessage('startAt must be a valid ISO timestamp'),
  body('endAt').isISO8601().withMessage('endAt must be a valid ISO timestamp'),
  body('reason').optional({ nullable: true }).isString().trim().isLength({ max: 500 }),
];

const listDepartmentsValidator = [query('includeInactive').optional().isBoolean()];

module.exports = {
  FACILITY_TYPES,
  registerFacilityValidator,
  updateFacilityValidator,
  departmentIdValidator,
  createDepartmentValidator,
  updateDepartmentValidator,
  addDoctorValidator,
  hoursValidator,
  closureIdValidator,
  createClosureValidator,
  listDepartmentsValidator,
};
