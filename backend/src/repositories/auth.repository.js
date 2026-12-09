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

async function createOtpCode({ userId, purpose, codeHash, expiresAt }) {
  // Invalidate any previous unconsumed code for the same purpose.
  await db('otp_codes')
    .where({ user_id: userId, purpose })
    .whereNull('consumed_at')
    .update({ consumed_at: db.fn.now() });

  const [row] = await db('otp_codes')
    .insert({
      user_id: userId,
      purpose,
      code_hash: codeHash,
      expires_at: expiresAt,
    })
    .returning(['id', 'user_id', 'purpose', 'expires_at', 'created_at']);
  return row;
}

async function findLatestOtpCode(userId, purpose, trx = db) {
  return trx('otp_codes')
    .where({ user_id: userId, purpose })
    .whereNull('consumed_at')
    .orderBy('created_at', 'desc')
    .first();
}

async function consumeOtpCode(id, trx = db) {
  return trx('otp_codes')
    .where({ id })
    .update({ consumed_at: trx.fn.now() });
}

async function incrementOtpAttempts(id, trx = db) {
  return trx('otp_codes').where({ id }).increment('attempts', 1);
}

async function updatePassword(userId, passwordHash, trx = db) {
  const [updated] = await trx('users')
    .where({ id: userId })
    .update({
      password_hash: passwordHash,
      failed_attempts: 0,
      locked_until: null,
      updated_at: trx.fn.now(),
    })
    .returning(['id', 'phone', 'email', 'role', 'status', 'updated_at']);
  return updated;
}

async function getProfile(userId, trx = db) {
  const user = await trx('users')
    .select('id', 'phone', 'email', 'role', 'status', 'created_at', 'updated_at')
    .where({ id: userId })
    .first();

  if (!user) return null;

  let patient = null;
  if (user.role === 'patient') {
    patient = await trx('patients').where({ user_id: userId }).first();
  }

  let doctor = null;
  if (user.role === 'doctor') {
    doctor = await trx('doctors')
      .leftJoin('specialties as s', 'doctors.specialty_id', 's.id')
      .select('doctors.*', 's.name as specialty_name')
      .where('doctors.user_id', userId)
      .first();
  }

  let facility = null;
  if (user.role === 'facility_admin') {
    facility = await trx('facility_administrators as fa')
      .join('facilities as f', 'fa.facility_id', 'f.id')
      .select('f.*')
      .where('fa.user_id', userId)
      .first();
  }

  return { user, patient, doctor, facility };
}

async function updateProfile(userId, payload, trx = db) {
  const user = await trx('users').where({ id: userId }).first();
  if (!user) return null;

  const userPatch = {};
  if (payload.email !== undefined) {
    userPatch.email = payload.email ? String(payload.email).trim().toLowerCase() : null;
  }
  if (payload.phone !== undefined) {
    userPatch.phone = payload.phone ? String(payload.phone).trim() : null;
  }
  if (Object.keys(userPatch).length) {
    userPatch.updated_at = trx.fn.now();
    await trx('users').where({ id: userId }).update(userPatch);
  }

  if (user.role === 'patient') {
    const patch = {};
    if (payload.firstName !== undefined) patch.first_name = payload.firstName;
    if (payload.lastName !== undefined) patch.last_name = payload.lastName;
    if (payload.dateOfBirth !== undefined) patch.date_of_birth = payload.dateOfBirth || null;
    if (payload.gender !== undefined) patch.gender = payload.gender || null;
    if (Object.keys(patch).length) {
      patch.updated_at = trx.fn.now();
      await trx('patients').where({ user_id: userId }).update(patch);
    }
  }

  if (user.role === 'doctor') {
    const patch = {};
    if (payload.firstName !== undefined) patch.first_name = payload.firstName;
    if (payload.lastName !== undefined) patch.last_name = payload.lastName;
    if (payload.bio !== undefined) patch.bio = payload.bio || null;
    if (payload.specialtyId !== undefined) patch.specialty_id = payload.specialtyId || null;
    if (Object.keys(patch).length) {
      patch.updated_at = trx.fn.now();
      await trx('doctors').where({ user_id: userId }).update(patch);
    }
  }

  return getProfile(userId, trx);
}

module.exports = {
  createOtpCode,
  findLatestOtpCode,
  consumeOtpCode,
  incrementOtpAttempts,
  updatePassword,
  getProfile,
  updateProfile,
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