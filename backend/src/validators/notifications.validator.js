const { param, query } = require('express-validator');

const notificationIdParamValidator = [
  param('id')
    .isUUID()
    .withMessage('id must be a valid UUID'),
];

const listNotificationsValidator = [
  query('unreadOnly')
    .optional()
    .isBoolean()
    .withMessage('unreadOnly must be a boolean'),
  query('page')
    .optional()
    .isInt({ min: 1 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }),
];

module.exports = {
  notificationIdParamValidator,
  listNotificationsValidator,
};