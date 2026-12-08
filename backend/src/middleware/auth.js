const ApiError = require('../utils/apiError');
const { verifyAccessToken } = require('../utils/jwt');
const db = require('../config/db');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(ApiError.unauthorized('Missing or malformed authorization token', 'MISSING_TOKEN'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(ApiError.unauthorized('Missing access token', 'MISSING_TOKEN'));
    }

    const decoded = verifyAccessToken(token);
    const userId = decoded.sub || decoded.userId || decoded.id;
    if (!userId) {
      return next(ApiError.unauthorized('Invalid token payload', 'INVALID_TOKEN_PAYLOAD'));
    }

    const user = await db('users').where({ id: userId }).first();
    if (!user) {
      return next(ApiError.unauthorized('User account not found', 'USER_NOT_FOUND'));
    }

    if (user.status && user.status !== 'active') {
      return next(ApiError.forbidden(`Account is ${user.status}`, 'ACCOUNT_INACTIVE'));
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return next(ApiError.locked('Account is temporarily locked due to failed logins', 'ACCOUNT_LOCKED'));
    }

    req.user = {
      id: user.id,
      role: user.role,
      phone: user.phone,
      email: user.email,
      status: user.status,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;