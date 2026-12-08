const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const {
  MAX_FAILED_LOGINS,
  LOCKOUT_MINUTES,
} = require('../config/constants');
const ApiError = require('../utils/apiError');
const { hashPassword, verifyPassword } = require('../utils/password');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwt');
const authRepo = require('../repositories/auth.repository');
const { writeAuditLog } = require('../middleware/audit');

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash: _ignored, ...safe } = user;
  return safe;
}

function getRefreshExpiryDate(refreshToken) {
  const decoded = jwt.decode(refreshToken);
  if (decoded && decoded.exp) {
    return new Date(decoded.exp * 1000).toISOString();
  }
  return new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
}

async function issueSessionTokens(user) {
  const basePayload = {
    sub: user.id,
    role: user.role,
    phone: user.phone,
  };
  const accessToken = signAccessToken({ ...basePayload, jti: crypto.randomUUID() });
  const refreshToken = signRefreshToken({ ...basePayload, jti: crypto.randomUUID() });
  const expiresAt = getRefreshExpiryDate(refreshToken);

  await authRepo.saveRefreshToken({
    userId: user.id,
    rawToken: refreshToken,
    expiresAt,
  });

  return {
    accessToken,
    refreshToken,
    expiresAt,
  };
}

async function registerPatient({ phone, email, password, firstName, lastName, dateOfBirth, gender }, ipAddress) {
  if (!phone && !email) {
    throw ApiError.badRequest('Phone number or email is required', null, 'IDENTIFIER_REQUIRED');
  }

  if (phone) {
    const existingPhone = await authRepo.findUserByPhone(phone);
    if (existingPhone) {
      throw ApiError.conflict('An account with this phone number already exists', 'PHONE_EXISTS');
    }
  }

  if (email) {
    const existingEmail = await authRepo.findUserByEmail(email);
    if (existingEmail) {
      throw ApiError.conflict('An account with this email already exists', 'EMAIL_EXISTS');
    }
  }

  const passwordHash = await hashPassword(password);

  const user = await db.transaction(async (trx) =>
    authRepo.createPatientUser(trx, {
      phone,
      email,
      passwordHash,
      firstName,
      lastName,
      dateOfBirth,
      gender,
    })
  );

  const tokens = await issueSessionTokens(user);

  await writeAuditLog({
    actorUserId: user.id,
    action: 'AUTH_REGISTER',
    entityType: 'users',
    entityId: user.id,
    metadata: { role: user.role },
    ipAddress,
  });

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

async function login({ identifier, phone, email, password }, ipAddress) {
  const lookup = identifier || phone || email;
  const user = await authRepo.findUserByIdentifier(lookup);

  if (!user) {
    throw ApiError.unauthorized('Invalid credentials', 'INVALID_CREDENTIALS');
  }

  if (user.status && user.status !== 'active') {
    throw ApiError.forbidden(`Account is ${user.status}`, 'ACCOUNT_INACTIVE');
  }

  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    throw ApiError.locked(
      `Account locked due to ${MAX_FAILED_LOGINS} failed attempts. Try again later.`,
      'ACCOUNT_LOCKED'
    );
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    const nextAttempts = (Number(user.failed_attempts) || 0) + 1;
    const lockedUntil =
      nextAttempts >= MAX_FAILED_LOGINS
        ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
        : null;

    await authRepo.recordFailedLogin(user.id, nextAttempts, lockedUntil);

    if (lockedUntil) {
      throw ApiError.locked(
        `Account locked for ${LOCKOUT_MINUTES} minutes after ${MAX_FAILED_LOGINS} failed attempts`,
        'ACCOUNT_LOCKED'
      );
    }

    throw ApiError.unauthorized('Invalid credentials', 'INVALID_CREDENTIALS');
  }

  if ((Number(user.failed_attempts) || 0) > 0 || user.locked_until) {
    await authRepo.resetLoginAttempts(user.id);
  }

  const tokens = await issueSessionTokens(user);

  await writeAuditLog({
    actorUserId: user.id,
    action: 'AUTH_LOGIN',
    entityType: 'users',
    entityId: user.id,
    metadata: { role: user.role },
    ipAddress,
  });

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

async function refreshSession(refreshToken, ipAddress) {
  if (!refreshToken) {
    throw ApiError.badRequest('Refresh token is required', null, 'REFRESH_TOKEN_REQUIRED');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw ApiError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Refresh token expired' : 'Invalid refresh token',
      'INVALID_REFRESH_TOKEN'
    );
  }

  const stored = await authRepo.findActiveRefreshToken(refreshToken);
  if (!stored) {
    throw ApiError.unauthorized('Refresh token is revoked or invalid', 'REFRESH_TOKEN_REVOKED');
  }

  const userId = decoded.sub || stored.user_id;
  const user = await authRepo.findUserById(userId);
  if (!user || (user.status && user.status !== 'active')) {
    throw ApiError.unauthorized('User account is inactive or missing', 'USER_UNAVAILABLE');
  }

  await authRepo.revokeRefreshToken(refreshToken);
  const tokens = await issueSessionTokens(user);

  await writeAuditLog({
    actorUserId: user.id,
    action: 'AUTH_REFRESH',
    entityType: 'users',
    entityId: user.id,
    ipAddress,
  });

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
}

async function logout(refreshToken, actorUserId = null, ipAddress = null) {
  if (refreshToken) {
    await authRepo.revokeRefreshToken(refreshToken);
  }

  if (actorUserId) {
    await writeAuditLog({
      actorUserId,
      action: 'AUTH_LOGOUT',
      entityType: 'users',
      entityId: actorUserId,
      ipAddress,
    });
  }

  return { loggedOut: true };
}

async function getCurrentUser(userId) {
  const user = await authRepo.findUserById(userId);
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}

module.exports = {
  registerPatient,
  login,
  refreshSession,
  logout,
  getCurrentUser,
};