const { validationResult } = require('express-validator');
const ApiError = require('../utils/apiError');

function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  const formatted = result.array().map((item) => ({
    field: item.path || item.param,
    message: item.msg,
  }));
  return next(ApiError.badRequest('Validation failed', formatted, 'VALIDATION_ERROR'));
}

module.exports = validate;