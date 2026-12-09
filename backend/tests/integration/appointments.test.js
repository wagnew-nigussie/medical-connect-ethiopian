const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const db = require('../../src/config/db');
const env = require('../../src/config/env');
const { cleanTables } = require('../db/setup');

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

describe('Phase 4.3 & 4.4: Slot Discovery & Appointment Lifecycle Integration', () => {
  beforeEach(async () => {
    await cleanTables(db, [
      'refresh_tokens',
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
  });

  afterAll(async () => {
    await db.destroy();
  });

  async function seedClinicFixtures() {
    const [region] = await db('regions').insert({ name: 'Amhara' }).returning('*');
    const [city] = await db('cities')
      .insert({ name: 'Woldia', region_id: region.id })
      .returning('*');
    const [specialty] = await db('specialties')
      .insert({ name: 'General Medicine' })
      .returning('*');

    const [facility] = await db('facilities')
      .insert({
        name: 'Woldia General Hospital',
        type: 'hospital',
        city_id: city.id,
        address: 'Main Road, Woldia',
        phone: '+251331110001',
        status: 'verified',
      })
      .returning('*');

    const [doctorUser] = await db('users')
      .insert({
        phone: '+251911000101',
        email: 'dr.selam@example.com',
        password_hash: 'hashed_test_password',
        role: 'doctor',
        status: 'active',
      })
      .returning('*');

    const [doctor] = await db('doctors')
      .insert({
        user_id: doctorUser.id,
        first_name: 'Selam',
        last_name: 'Kebede',
        specialty_id: specialty.id,
        license_no: 'ETH-MED-2001',
        bio: 'General practitioner',
        verification_status: 'verified',
      })
      .returning('*');

    await db('doctor_facilities').insert({
      doctor_id: doctor.id,
      facility_id: facility.id,
    });

    const [patientAUser] = await db('users')
      .insert({
        phone: '+251911000102',
        email: 'patient.a@example.com',
        password_hash: 'hashed_test_password',
        role: 'patient',
        status: 'active',
      })
      .returning('*');

    const [patientBUser] = await db('users')
      .insert({
        phone: '+251911000103',
        email: 'patient.b@example.com',
        password_hash: 'hashed_test_password',
        role: 'patient',
        status: 'active',
      })
      .returning('*');

    return { facility, doctorUser, doctor, patientAUser, patientBUser };
  }

  test('computes available slots, prevents double booking (409), enforces RBAC, and transitions status', async () => {
    const { facility, doctorUser, doctor, patientAUser, patientBUser } = await seedClinicFixtures();

    // 2026-12-14 is a Monday (UTC weekday 1)
    const testDate = '2026-12-14';
    await db('doctor_availability').insert({
      doctor_id: doctor.id,
      facility_id: facility.id,
      weekday: 1,
      start_time: '09:00',
      end_time: '11:00',
      slot_minutes: 60,
    });

    // Block 10:00-11:00 via doctor_time_off
    await db('doctor_time_off').insert({
      doctor_id: doctor.id,
      start_at: '2026-12-14T10:00:00.000Z',
      end_at: '2026-12-14T11:00:00.000Z',
      reason: 'Clinical round',
    });

    const slotsRes = await request(app).get(
      `/api/v1/appointments/slots?doctorId=${doctor.id}&facilityId=${facility.id}&date=${testDate}`
    );
    expect(slotsRes.status).toBe(200);
    expect(slotsRes.body.data).toHaveLength(1);
    expect(slotsRes.body.data[0].slot_start).toBe('2026-12-14T09:00:00.000Z');

    const patientAToken = makeAccessToken(patientAUser);
    const patientBToken = makeAccessToken(patientBUser);
    const doctorToken = makeAccessToken(doctorUser);

    // Patient A books 09:00-10:00
    const bookRes = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        doctorId: doctor.id,
        facilityId: facility.id,
        slotStart: '2026-12-14T09:00:00.000Z',
        slotEnd: '2026-12-14T10:00:00.000Z',
        reasonForVisit: 'Routine checkup',
      });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.status).toBe('pending');
    const apptId = bookRes.body.data.id;

    // Patient B tries overlapping slot -> 409 SLOT_CONFLICT
    const conflictRes = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patientBToken}`)
      .send({
        doctorId: doctor.id,
        facilityId: facility.id,
        slotStart: '2026-12-14T09:00:00.000Z',
        slotEnd: '2026-12-14T10:00:00.000Z',
      });
    expect(conflictRes.status).toBe(409);

    // Patient B cannot read Patient A's appointment -> 403
    const forbiddenGet = await request(app)
      .get(`/api/v1/appointments/${apptId}`)
      .set('Authorization', `Bearer ${patientBToken}`);
    expect(forbiddenGet.status).toBe(403);

    // Patient A cannot confirm -> 403
    const forbiddenConfirm = await request(app)
      .patch(`/api/v1/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${patientAToken}`);
    expect(forbiddenConfirm.status).toBe(403);

    // Doctor approves and completes
    const confirmRes = await request(app)
      .patch(`/api/v1/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.status).toBe('approved');

    const completeRes = await request(app)
      .patch(`/api/v1/appointments/${apptId}/complete`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe('completed');
  });

  test('supports reject, no-show, and rescheduling with status history', async () => {
    const { facility, doctorUser, doctor, patientAUser } = await seedClinicFixtures();
    const patientAToken = makeAccessToken(patientAUser);
    const doctorToken = makeAccessToken(doctorUser);

    // 1. Reject a pending appointment
    const bookRejectRes = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        doctorId: doctor.id,
        facilityId: facility.id,
        slotStart: '2026-12-15T09:00:00.000Z',
        slotEnd: '2026-12-15T09:30:00.000Z',
        reasonForVisit: 'Consultation',
      });
    expect(bookRejectRes.status).toBe(201);
    const rejectId = bookRejectRes.body.data.id;

    const rejectRes = await request(app)
      .patch(`/api/v1/appointments/${rejectId}/reject`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ reason: 'Emergency surgery' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('rejected');
    expect(rejectRes.body.data.rejection_reason).toBe('Emergency surgery');

    // 2. Mark an approved appointment as no_show, and confirm rescheduling from no_show is blocked (409)
    const bookNoShowRes = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        doctorId: doctor.id,
        facilityId: facility.id,
        slotStart: '2026-12-15T10:00:00.000Z',
        slotEnd: '2026-12-15T10:30:00.000Z',
        reasonForVisit: 'Follow-up',
      });
    expect(bookNoShowRes.status).toBe(201);
    const noShowId = bookNoShowRes.body.data.id;

    await request(app)
      .patch(`/api/v1/appointments/${noShowId}/confirm`)
      .set('Authorization', `Bearer ${doctorToken}`);

    const noShowRes = await request(app)
      .patch(`/api/v1/appointments/${noShowId}/no-show`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(noShowRes.status).toBe(200);
    expect(noShowRes.body.data.status).toBe('no_show');

    const invalidReschedule = await request(app)
      .post(`/api/v1/appointments/${noShowId}/reschedule`)
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        slotStart: '2026-12-15T10:30:00.000Z',
        slotEnd: '2026-12-15T11:00:00.000Z',
      });
    expect(invalidReschedule.status).toBe(409);

    // 3. Reschedule an approved appointment into a new slot
    const bookReschedRes = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        doctorId: doctor.id,
        facilityId: facility.id,
        slotStart: '2026-12-15T10:30:00.000Z',
        slotEnd: '2026-12-15T11:00:00.000Z',
        reasonForVisit: 'Checkup',
      });
    expect(bookReschedRes.status).toBe(201);
    const reschedSourceId = bookReschedRes.body.data.id;

    await request(app)
      .patch(`/api/v1/appointments/${reschedSourceId}/confirm`)
      .set('Authorization', `Bearer ${doctorToken}`);

    const rescheduleRes = await request(app)
      .post(`/api/v1/appointments/${reschedSourceId}/reschedule`)
      .set('Authorization', `Bearer ${patientAToken}`)
      .send({
        slotStart: '2026-12-15T11:00:00.000Z',
        slotEnd: '2026-12-15T11:30:00.000Z',
        reason: 'Need new time',
      });
    expect(rescheduleRes.status).toBe(201);
    expect(rescheduleRes.body.data.status).toBe('pending');
    expect(rescheduleRes.body.data.reschedule_of).toBe(reschedSourceId);
    expect(rescheduleRes.body.data.reschedule_count).toBe(1);

    const historyRows = await db('appointment_status_history')
      .whereIn('appointment_id', [reschedSourceId, rescheduleRes.body.data.id])
      .orderBy('id', 'asc');
    expect(historyRows.length).toBeGreaterThanOrEqual(4);
  });
});