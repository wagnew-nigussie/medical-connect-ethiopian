const { body } = require('express-validator');

const registerValidator = [
  body('phone')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage('Phone number must be between 7 and 20 characters'),
  body('email')
    .optional({ nullable: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('password')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters'),
  body('firstName')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 }),
  body('lastName')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 }),
  body('dateOfBirth')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('dateOfBirth must be a valid ISO date'),
  body('gender')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 30 }),
  body().custom((value) => {
    if (!value.phone && !value.email) {
      throw new Error('Either phone or email is required');
    }
    return true;
  }),
];

const loginValidator = [
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required'),
  body().custom((value) => {
    if (!value.identifier && !value.phone && !value.email) {
      throw new Error('Identifier (phone or email) is required');
    }
    return true;
  }),
];

const refreshValidator = [
  body('refreshToken')
    .isString()
    .notEmpty()
    .withMessage('refreshToken is required'),
];

module.exports = {
  registerValidator,
  loginValidator,
  refreshValidator,
};