const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const toInt = (val, fallback) => {
  const parsed = parseInt(val, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const toBool = (val, fallback = false) => {
  if (val === undefined || val === null || val === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(val).toLowerCase());
};

const splitList = (val) =>
  String(val || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const env = {
  nodeEnv,
  isProduction,
  appName: process.env.APP_NAME || 'medical-connect-ethiopia-api',
  port: toInt(process.env.PORT, 5000),

  databaseUrl: process.env.DATABASE_URL || '',
  testDatabaseUrl: process.env.TEST_DATABASE_URL || '',

  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ||
    process.env.JWT_SECRET ||
    'dev_access_secret_change_in_prod',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_SECRET ||
    'dev_refresh_secret_change_in_prod',
  jwtAccessTtl: process.env.JWT_ACCESS_TTL || process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL || '30d',
  bcryptRounds: toInt(process.env.BCRYPT_ROUNDS, 12),

  corsOrigins: splitList(process.env.CORS_ORIGINS || process.env.CLIENT_URL) || [],
  trustProxy: toBool(process.env.TRUST_PROXY, isProduction),
  logLevel: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),

  otpTtlMinutes: toInt(process.env.OTP_TTL_MINUTES, 10),
  exposeOtpInResponse: toBool(
    process.env.EXPOSE_OTP_IN_RESPONSE,
    nodeEnv !== 'production'
  ),

  fcm: {
    projectId: process.env.FCM_PROJECT_ID || '',
    clientEmail: process.env.FCM_CLIENT_EMAIL || '',
    privateKey: (process.env.FCM_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  },
};

if (isProduction) {
  const weakSecrets = [
    env.jwtAccessSecret,
    env.jwtRefreshSecret,
  ].filter((secret) => !secret || secret.length < 32 || secret.includes('change_in_prod'));

  if (weakSecrets.length) {
    throw new Error(
      'Refusing to start in production with missing or weak JWT secrets. ' +
        'Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET to strong values.'
    );
  }

  if (!env.databaseUrl && !process.env.DB_NAME) {
    throw new Error('DATABASE_URL (or DB_* variables) must be set in production.');
  }
}

module.exports = env;
