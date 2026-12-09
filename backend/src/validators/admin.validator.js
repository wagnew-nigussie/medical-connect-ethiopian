const { body, param, query } = require('express-validator');

const USER_STATUSES = ['active', 'suspended', 'pending'];
const VERIFICATION_STATUSES = ['verified', 'rejected', 'suspended'];

const idParamValidator = [
  param('id').isUUID().withMessage('id must be a valid UUID'),
];

const listUsersValidator = [
  query('role').optional().isIn(['patient', 'doctor', 'facility_admin', 'sysadmin']),
  query('status').optional().isIn(USER_STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const listFacilitiesValidator = [
  query('status').optional().isIn(['pending', 'verified', 'rejected', 'suspended']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const listDoctorsValidator = [
  query('status')
    .optional()
    .isIn(['pending', 'verified', 'rejected', 'suspended']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const createReferenceValidator = [
  body('type').isIn(['region', 'city', 'specialty']),
  body('name').isString().trim().notEmpty().isLength({ max: 120 }),
  body('regionId').optional({ nullable: true }).isUUID(),
];

const paginationValidator = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const updateUserStatusValidator = [
  ...idParamValidator,
  body('status')
    .isIn(USER_STATUSES)
    .withMessage(`status must be one of: ${USER_STATUSES.join(', ')}`),
  body('reason').optional({ nullable: true }).isString().trim().isLength({ max: 500 }),
];

const verificationDecisionValidator = [
  ...idParamValidator,
  body('status')
    .isIn(VERIFICATION_STATUSES)
    .withMessage(`status must be one of: ${VERIFICATION_STATUSES.join(', ')}`),
  body('note').optional({ nullable: true }).isString().trim().isLength({ max: 500 }),
];

module.exports = {
  idParamValidator,
  listUsersValidator,
  updateUserStatusValidator,
  verificationDecisionValidator,
  listFacilitiesValidator,
  listDoctorsValidator,
  createReferenceValidator,
  paginationValidator,
};