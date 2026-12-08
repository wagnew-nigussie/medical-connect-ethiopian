const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/db');
const { cleanTables } = require('../db/setup');

describe('Phase 4.1: Health, Auth & RBAC Integration', () => {
  beforeEach(async () => {
    await cleanTables(db, [
      'refresh_tokens',
      'appointment_status_history',
      'reviews',
      'appointments',
      'doctor_schedules',
      'doctor_facilities',
      'doctors',
      'facility_admins',
      'facilities',
      'patients',
      'users',
    ]);
  });

  afterAll(async () => {
    await db.destroy();
  });

  test('GET /api/v1/health returns 200 and connected DB', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.db).toBe('connected');
  });

  test('registers patient, fetches /me, refreshes token, and logs out', async () => {
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        phone: '+251911223344',
        password: 'StrongPassword123!',
        firstName: 'Hanna',
        lastName: 'Alemu',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.user.role).toBe('patient');
    expect(regRes.body.data.user.password_hash).toBeUndefined();
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.body.data.refreshToken).toBeTruthy();

    const { accessToken, refreshToken } = regRes.body.data;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.phone).toBe('+251911223344');

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).toBeTruthy();

    const oldRefreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

    expect(oldRefreshRes.status).toBe(401);

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: refreshRes.body.data.refreshToken });

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.data.loggedOut).toBe(true);
  });

  test('locks account after 5 failed login attempts (BR-22)', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({
        phone: '+251911556677',
        password: 'CorrectPassword123!',
        firstName: 'Yonas',
        lastName: 'Bekele',
      });

    for (let i = 1; i <= 5; i += 1) {
      const failRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: '+251911556677',
          password: 'WrongPassword!',
        });

      if (i < 5) {
        expect(failRes.status).toBe(401);
      } else {
        expect(failRes.status).toBe(423);
      }
    }
  });
});