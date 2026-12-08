const { param, query } = require('express-validator');

const idParamValidator = [
  param('id')
    .isUUID()
    .withMessage('id must be a valid UUID'),
];

const cityListValidator = [
  query('regionId')
    .optional()
    .isUUID()
    .withMessage('regionId must be a valid UUID'),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }),
];

const facilityListValidator = [
  query('cityId')
    .optional()
    .isUUID()
    .withMessage('cityId must be a valid UUID'),
  query('regionId')
    .optional()
    .isUUID()
    .withMessage('regionId must be a valid UUID'),
  query('specialtyId')
    .optional()
    .isUUID()
    .withMessage('specialtyId must be a valid UUID'),
  query('type')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 50 }),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }),
  query('page')
    .optional()
    .isInt({ min: 1 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }),
];

const doctorListValidator = [
  query('specialtyId')
    .optional()
    .isUUID()
    .withMessage('specialtyId must be a valid UUID'),
  query('facilityId')
    .optional()
    .isUUID()
    .withMessage('facilityId must be a valid UUID'),
  query('cityId')
    .optional()
    .isUUID()
    .withMessage('cityId must be a valid UUID'),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }),
  query('page')
    .optional()
    .isInt({ min: 1 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }),
];

module.exports = {
  idParamValidator,
  cityListValidator,
  facilityListValidator,
  doctorListValidator,
};