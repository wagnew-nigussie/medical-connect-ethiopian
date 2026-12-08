const env = require('../config/env');
const logger = require('../utils/logger');
const ApiError = require('../utils/apiError');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details || null;

  if (err.code === '23505') {
    statusCode = 409;
    code = 'CONFLICT_UNIQUE';
    message = 'Duplicate record violates unique constraint';
  } else if (err.code === '23503') {
    statusCode = 400;
    code = 'INVALID_REFERENCE';
    message = 'Referenced record does not exist or cannot be removed';
  } else if (err.code === '23514' || err.code === '22P02' || err.code === '23P01') {
    statusCode = 400;
    code = 'CONSTRAINT_VIOLATION';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
  }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code,
      error: err.message,
      ...(env.nodeEnv !== 'production' ? { stack: err.stack } : {}),
    });
  } else {
    logger.warn('Request error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code,
      message,
    });
  }

  const response = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      ...(env.nodeEnv !== 'production' && statusCode >= 500 && !(err instanceof ApiError)
        ? { debug: err.message }
        : {}),
    },
  };

  res.status(statusCode).json(response);
}

module.exports = errorHandler;