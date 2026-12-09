const request = require('supertest');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const app = require('../../src/app');
const db = require('../../src/config/db');
const env = require('../../src/config/env');
const { cleanTables, insertExisting } = require('../db/setup');

function makeAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      phone: user.phone,
    },
    env.jwtAccessSecret,
    { expiresIn: '1h' }
  );
}

describe('Admin & Swagger API', () => {
  let sysadmin;
  let sysadminToken;
  let patientToken;

  beforeEach(async () => {
    await cleanTables(db, [
      'refresh_tokens',
      'notifications',
      'complaints',
      'appointment_status_history',
      'reviews',
      'appointments',
      'doctor_availability',
      'doctor_time_off',
      'doctor_facilities',
      'doctors',
      'facility_administrators',
      'facilities',
      'patients',
      'users',
      'cities',
      'regions',
      'specialties',
    ]);

    const [adminRow] = await insertExisting(db, 'users', {
      phone: '+251911000099',
      email: 'sysadmin@medconnect.et',
      password_hash: 'hashed-password',
      role: 'sysadmin',
      status: 'active',
    });

    const [patientRow] = await insertExisting(db, 'users', {
      phone: '+251911000011',
      email: 'patient@medconnect.et',
      password_hash: 'hashed-password',
      role: 'patient',
      status: 'active',
    });

    sysadmin = adminRow;
    sysadminToken = makeAccessToken(sysadmin);
    patientToken = makeAccessToken(patientRow);
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('rejects unauthenticated and non-sysadmin requests to /api/v1/admin/overview', async () => {
    const unauth = await request(app).get('/api/v1/admin/overview');
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(forbidden.status).toBe(403);
  });

  test('allows sysadmin to read overview counts and paginated users', async () => {
    const overviewRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${sysadminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.success).toBe(true);
    expect(typeof overviewRes.body.data.users).toBe('number');

    const usersRes = await request(app)
      .get('/api/v1/admin/users?page=1&limit=10')
      .set('Authorization', `Bearer ${sysadminToken}`);
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.success).toBe(true);
    expect(Array.isArray(usersRes.body.data.items)).toBe(true);
  });

  test('updates user status and blocks self-suspension', async () => {
    const [targetUser] = await insertExisting(db, 'users', {
      phone: '+251911000022',
      email: 'target@medconnect.et',
      password_hash: 'hashed-password',
      role: 'patient',
      status: 'active',
    });

    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${targetUser.id}/status`)
      .set('Authorization', `Bearer ${sysadminToken}`)
      .send({ status: 'suspended', reason: 'Policy review' });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.status).toBe('suspended');

    const selfSuspendRes = await request(app)
      .patch(`/api/v1/admin/users/${sysadmin.id}/status`)
      .set('Authorization', `Bearer ${sysadminToken}`)
      .send({ status: 'suspended' });
    expect(selfSuspendRes.status).toBe(400);
  });

  test('verifies doctor and facility records as sysadmin', async () => {
    const [docUser] = await insertExisting(db, 'users', {
      phone: '+251911000033',
      email: 'doctor@medconnect.et',
      password_hash: 'hashed-password',
      role: 'doctor',
      status: 'active',
    });

    const [doctor] = await insertExisting(db, 'doctors', {
      id: crypto.randomUUID(),
      user_id: docUser.id,
      first_name: 'Selamawit',
      last_name: 'Bekele',
      full_name: 'Dr. Selamawit Bekele',
      license_number: 'ETH-MED-1001',
      verification_status: 'pending',
    });

    const docVerifyRes = await request(app)
      .patch(`/api/v1/admin/doctors/${doctor.id}/verify`)
      .set('Authorization', `Bearer ${sysadminToken}`)
      .send({ status: 'verified', note: 'License confirmed' });
    expect(docVerifyRes.status).toBe(200);
    expect(docVerifyRes.body.data.verification_status).toBe('verified');

    const [region] = await insertExisting(db, 'regions', {
      id: crypto.randomUUID(),
      name: 'Amhara',
    });

    const [city] = await insertExisting(db, 'cities', {
      id: crypto.randomUUID(),
      region_id: region ? region.id : null,
      name: 'Gondar',
    });

    const [facility] = await insertExisting(db, 'facilities', {
      id: crypto.randomUUID(),
      city_id: city ? city.id : null,
      name: 'Gondar Comprehensive Clinic',
      address: 'Piazza, Gondar',
      type: 'clinic',
      status: 'pending',
    });

    const facVerifyRes = await request(app)
      .patch(`/api/v1/admin/facilities/${facility.id}/verify`)
      .set('Authorization', `Bearer ${sysadminToken}`)
      .send({ status: 'verified', note: 'Facility inspected' });
    expect(facVerifyRes.status).toBe(200);
    expect(facVerifyRes.body.data.status).toBe('verified');
  });

  test('serves Swagger UI on /api/v1/docs/', async () => {
    const res = await request(app).get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Swagger UI');
  });
});