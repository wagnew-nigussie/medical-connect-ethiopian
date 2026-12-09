const { body, param, query } = require('express-validator');

const COMPLAINT_STATUSES = ['open', 'in_review', 'resolved', 'dismissed'];

const complaintIdParamValidator = [
  param('id')
    .isUUID()
    .withMessage('id must be a valid UUID'),
];

const createComplaintValidator = [
  body('targetType')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 50 }),
  body('targetId')
    .optional({ nullable: true })
    .isUUID()
    .withMessage('targetId must be a valid UUID'),
  body('subject')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('subject is required')
    .isLength({ max: 200 }),
  body('description')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('description is required')
    .isLength({ max: 2000 }),
];

const updateComplaintStatusValidator = [
  ...complaintIdParamValidator,
  body('status')
    .isIn(COMPLAINT_STATUSES)
    .withMessage(`status must be one of: ${COMPLAINT_STATUSES.join(', ')}`),
  body('resolutionNote')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 2000 }),
];

const listComplaintsValidator = [
  query('status')
    .optional()
    .isIn(COMPLAINT_STATUSES)
    .withMessage(`status must be one of: ${COMPLAINT_STATUSES.join(', ')}`),
  query('userId')
    .optional()
    .isUUID()
    .withMessage('userId must be a valid UUID'),
  query('page')
    .optional()
    .isInt({ min: 1 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }),
];

module.exports = {
  COMPLAINT_STATUSES,
  complaintIdParamValidator,
  createComplaintValidator,
  updateComplaintStatusValidator,
  listComplaintsValidator,
};