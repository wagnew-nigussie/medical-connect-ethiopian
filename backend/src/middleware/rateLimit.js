const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/apiError');

function createLimiter({ windowMs = 15 * 60 * 1000, max = 100, code = 'RATE_LIMIT_EXCEEDED' } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new ApiError(429, 'Too many requests, please try again later', code));
    },
  });
}

const apiRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  code: 'API_RATE_LIMIT',
});

const authRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  code: 'AUTH_RATE_LIMIT',
});

module.exports = {
  createLimiter,
  apiRateLimiter,
  authRateLimiter,
};