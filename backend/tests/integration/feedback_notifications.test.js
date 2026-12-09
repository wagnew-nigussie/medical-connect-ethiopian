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

describe('Phase 4.4 (Batch 6B): Reviews, Complaints & Notifications Integration', () => {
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
  });

  afterAll(async () => {
    await db.destroy();
  });

  async function seedBaseEntities() {
    const [region] = await db('regions').insert({ name: 'Amhara' }).returning('*');
    const [city] = await db('cities')
      .insert({ name: 'Gondar', region_id: region.id })
      .returning('*');
    const [specialty] = await db('specialties')
      .insert({ name: 'Pediatrics' })
      .returning('*');

    const [facility] = await db('facilities')
      .insert({
        name: 'University of Gondar Referral Hospital',
        type: 'hospital',
        city_id: city.id,
        address: 'Maraki, Gondar',
        phone: '+251581110001',
        status: 'verified',
      })
      .returning('*');

    const [doctorUser] = await db('users')
      .insert({
        phone: '+251911000201',
        email: 'dr.dawit@example.com',
        password_hash: 'hashed_test_password',
        role: 'doctor',
        status: 'active',
      })
      .returning('*');

    const [doctor] = await db('doctors')
      .insert({
        user_id: doctorUser.id,
        first_name: 'Dawit',
        last_name: 'Tadesse',
        specialty_id: specialty.id,
        license_no: 'ETH-MED-3001',
        bio: 'Pediatric specialist',
        verification_status: 'verified',
      })
      .returning('*');

    await db('doctor_facilities').insert({
      doctor_id: doctor.id,
      facility_id: facility.id,
    });

    const [patientUser] = await db('users')
      .insert({
        phone: '+251911000202',
        email: 'patient.one@example.com',
        password_hash: 'hashed_test_password',
        role: 'patient',
        status: 'active',
      })
      .returning('*');

    const [patientProfile] = await db('patients').insert({ user_id: patientUser.id, first_name: 'Abebe', last_name: 'Kebede' }).returning('*');

    const [otherUser] = await db('users')
      .insert({
        phone: '+251911000203',
        email: 'patient.two@example.com',
        password_hash: 'hashed_test_password',
        role: 'patient',
        status: 'active',
      })
      .returning('*');

    const [adminUser] = await db('users')
      .insert({
        phone: '+251911000204',
        email: 'admin.one@example.com',
        password_hash: 'hashed_test_password',
        role: 'sysadmin',
        status: 'active',
      })
      .returning('*');

    return { facility, doctor, patientUser, patientProfile, otherUser, adminUser };
  }

  test('reviews enforce completed appointment state, prevent duplicates, list, and update', async () => {
    const { facility, doctor, patientUser, patientProfile } = await seedBaseEntities();
    const patientToken = makeAccessToken(patientUser);

    const [pendingAppt] = await db('appointments')
      .insert({
        patient_id: patientProfile.user_id,
        doctor_id: doctor.id,
        facility_id: facility.id,
        slot_start: '2026-12-16T08:00:00.000Z',
        slot_end: '2026-12-16T08:30:00.000Z',
        status: 'pending',
        reason_for_visit: 'Initial check',
      })
      .returning('*');

    const earlyReviewRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        appointmentId: pendingAppt.id,
        rating: 5,
        comment: 'Too early',
      });
    expect(earlyReviewRes.status).toBe(409);

    const [completedAppt] = await db('appointments')
      .insert({
        patient_id: patientProfile.user_id,
        doctor_id: doctor.id,
        facility_id: facility.id,
        slot_start: '2026-12-16T09:00:00.000Z',
        slot_end: '2026-12-16T09:30:00.000Z',
        status: 'completed',
        reason_for_visit: 'Completed visit',
      })
      .returning('*');

    const createRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        appointmentId: completedAppt.id,
        rating: 5,
        comment: 'Attentive and thorough care',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.rating).toBe(5);
    const reviewId = createRes.body.data.id;

    const dupRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        appointmentId: completedAppt.id,
        rating: 4,
        comment: 'Duplicate attempt',
      });
    expect(dupRes.status).toBe(409);

    const listRes = await request(app).get(`/api/v1/reviews?doctorId=${doctor.id}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items).toHaveLength(1);

    const patchRes = await request(app)
      .patch(`/api/v1/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ rating: 4, comment: 'Updated rating after follow-up' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.rating).toBe(4);
  });

  test('complaints support creation, access control, and status lifecycle transitions', async () => {
    const { patientUser, otherUser, adminUser } = await seedBaseEntities();
    const patientToken = makeAccessToken(patientUser);
    const otherToken = makeAccessToken(otherUser);
    const adminToken = makeAccessToken(adminUser);

    const createRes = await request(app)
      .post('/api/v1/complaints')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        subject: 'Long waiting queue',
        description: 'Waited two hours past scheduled time',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('open');
    const complaintId = createRes.body.data.id;

    const forbiddenGet = await request(app)
      .get(`/api/v1/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbiddenGet.status).toBe(403);

    const reviewRes = await request(app)
      .patch(`/api/v1/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'in_review', resolutionNote: 'Checking clinic schedule' });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.status).toBe('in_review');

    const resolveRes = await request(app)
      .patch(`/api/v1/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved', resolutionNote: 'Slot buffer added' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
  });

  test('notifications support unread filtering, single mark-read, and mark-all-read', async () => {
    const { patientUser } = await seedBaseEntities();
    const patientToken = makeAccessToken(patientUser);

    const [n1, n2] = await db('notifications')
      .insert([
        {
          user_id: patientUser.id,
          type: 'appointment_approved',
          payload: { message: 'Appointment approved' },
        },
        {
          user_id: patientUser.id,
          type: 'appointment_reminder',
          payload: { message: 'Reminder for tomorrow' },
        },
      ])
      .returning('*');

    const unreadRes = await request(app)
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(unreadRes.status).toBe(200);
    expect(unreadRes.body.data.items).toHaveLength(2);

    const markOneRes = await request(app)
      .patch(`/api/v1/notifications/${n1.id}/read`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(markOneRes.status).toBe(200);
    expect(markOneRes.body.data.read_at).toBeTruthy();

    const markAllRes = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(markAllRes.status).toBe(200);
    expect(markAllRes.body.data.updatedCount).toBe(1);

    const remainingUnread = await request(app)
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(remainingUnread.body.data.items).toHaveLength(0);
    expect(n2.id).toBeTruthy();
  });
});