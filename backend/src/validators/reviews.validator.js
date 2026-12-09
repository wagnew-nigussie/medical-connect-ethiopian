const { body, param, query } = require('express-validator');

const reviewIdParamValidator = [
  param('id')
    .isUUID()
    .withMessage('id must be a valid UUID'),
];

const createReviewValidator = [
  body('appointmentId')
    .isUUID()
    .withMessage('appointmentId must be a valid UUID'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('rating must be an integer between 1 and 5'),
  body('comment')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 1000 }),
];

const updateReviewValidator = [
  ...reviewIdParamValidator,
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('rating must be an integer between 1 and 5'),
  body('comment')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 1000 }),
];

const listReviewsValidator = [
  query('doctorId')
    .optional()
    .isUUID()
    .withMessage('doctorId must be a valid UUID'),
  query('facilityId')
    .optional()
    .isUUID()
    .withMessage('facilityId must be a valid UUID'),
  query('patientId')
    .optional()
    .isUUID()
    .withMessage('patientId must be a valid UUID'),
  query('page')
    .optional()
    .isInt({ min: 1 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }),
];

module.exports = {
  reviewIdParamValidator,
  createReviewValidator,
  updateReviewValidator,
  listReviewsValidator,
};