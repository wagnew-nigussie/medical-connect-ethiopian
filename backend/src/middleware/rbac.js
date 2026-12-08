const ApiError = require('../utils/apiError');

function authorize(...allowedRoles) {
  const normalized = allowedRoles.flat().filter(Boolean);

  return function rbacGuard(req, _res, next) {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required', 'AUTH_REQUIRED'));
    }

    if (normalized.length > 0 && !normalized.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Role '${req.user.role}' is not permitted to access this resource`,
          'FORBIDDEN_ROLE'
        )
      );
    }

    return next();
  };
}

module.exports = authorize;