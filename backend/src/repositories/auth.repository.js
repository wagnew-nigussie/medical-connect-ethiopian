const crypto = require('crypto');
const db = require('../config/db');

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

async function findUserByPhone(phone) {
  if (!phone) return null;
  return db('users').where({ phone: String(phone).trim() }).first();
}

async function findUserByEmail(email) {
  if (!email) return null;
  return db('users')
    .whereRaw('LOWER(email) = LOWER(?)', [String(email).trim()])
    .first();
}

async function findUserByIdentifier(identifier) {
  const trimmed = String(identifier || '').trim();
  if (!trimmed) return null;
  if (trimmed.includes('@')) {
    return findUserByEmail(trimmed);
  }
  return findUserByPhone(trimmed);
}

async function findUserById(id) {
  if (!id) return null;
  return db('users').where({ id }).first();
}

async function createPatientUser(trx, { phone, email, passwordHash, firstName, lastName, dateOfBirth, gender }) {
  const [user] = await trx('users')
    .insert({
      phone: phone ? String(phone).trim() : null,
      email: email ? String(email).trim().toLowerCase() : null,
      password_hash: passwordHash,
      role: 'patient',
      status: 'active',
      failed_attempts: 0,
      locked_until: null,
    })
    .returning([
      'id',
      'phone',
      'email',
      'role',
      'status',
      'failed_attempts',
      'locked_until',
      'created_at',
      'updated_at',
    ]);

  const patientCols = await db('patients').columnInfo();
  const patientPayload = { user_id: user.id };
  if ('first_name' in patientCols) patientPayload.first_name = firstName || 'Patient';
  if ('last_name' in patientCols) patientPayload.last_name = lastName || 'User';
  if ('date_of_birth' in patientCols && dateOfBirth) patientPayload.date_of_birth = dateOfBirth;
  if ('gender' in patientCols && gender) patientPayload.gender = gender;

  await trx('patients').insert(patientPayload);

  return user;
}

async function recordFailedLogin(userId, nextAttempts, lockedUntil) {
  const [updated] = await db('users')
    .where({ id: userId })
    .update({
      failed_attempts: nextAttempts,
      locked_until: lockedUntil,
      updated_at: db.fn.now(),
    })
    .returning(['id', 'failed_attempts', 'locked_until', 'status']);
  return updated;
}

async function resetLoginAttempts(userId) {
  const [updated] = await db('users')
    .where({ id: userId })
    .update({
      failed_attempts: 0,
      locked_until: null,
      updated_at: db.fn.now(),
    })
    .returning(['id', 'failed_attempts', 'locked_until', 'status']);
  return updated;
}

async function saveRefreshToken({ userId, rawToken, expiresAt }) {
  const tokenHash = hashToken(rawToken);
  const [row] = await db('refresh_tokens')
    .insert({
      user_id: userId,
      token_hash: tokenHash,
      expires_at: expiresAt,
      revoked_at: null,
    })
    .returning(['id', 'user_id', 'expires_at', 'revoked_at', 'created_at']);
  return row;
}

async function findActiveRefreshToken(rawToken) {
  const tokenHash = hashToken(rawToken);
  return db('refresh_tokens')
    .where({ token_hash: tokenHash })
    .whereNull('revoked_at')
    .andWhere('expires_at', '>', db.fn.now())
    .first();
}

async function revokeRefreshToken(rawToken) {
  if (!rawToken) return 0;
  const tokenHash = hashToken(rawToken);
  return db('refresh_tokens')
    .where({ token_hash: tokenHash })
    .whereNull('revoked_at')
    .update({ revoked_at: db.fn.now() });
}

async function revokeAllUserRefreshTokens(userId) {
  return db('refresh_tokens')
    .where({ user_id: userId })
    .whereNull('revoked_at')
    .update({ revoked_at: db.fn.now() });
}

module.exports = {
  hashToken,
  findUserByPhone,
  findUserByEmail,
  findUserByIdentifier,
  findUserById,
  createPatientUser,
  recordFailedLogin,
  resetLoginAttempts,
  saveRefreshToken,
  findActiveRefreshToken,
  revokeRefreshToken,
  revokeAllUserRefreshTokens,
};