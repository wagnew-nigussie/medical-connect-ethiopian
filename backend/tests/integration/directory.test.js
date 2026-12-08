const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/db');
const { cleanTables } = require('../db/setup');

describe('Phase 4.2: Reference Data & Public Directory Integration', () => {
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

  test('lists regions, cities (with regionId filter), and specialties', async () => {
    const [amhara] = await db('regions').insert({ name: 'Amhara' }).returning('*');
    const [addis] = await db('regions').insert({ name: 'Addis Ababa' }).returning('*');

    await db('cities').insert([
      { name: 'Gondar', region_id: amhara.id },
      { name: 'Woldia', region_id: amhara.id },
      { name: 'Addis Ababa', region_id: addis.id },
    ]);

    await db('specialties').insert([
      { name: 'Cardiology' },
      { name: 'Pediatrics' },
    ]);

    const regionsRes = await request(app).get('/api/v1/regions');
    expect(regionsRes.status).toBe(200);
    expect(regionsRes.body.success).toBe(true);
    expect(regionsRes.body.data).toHaveLength(2);

    const citiesRes = await request(app).get(`/api/v1/cities?regionId=${amhara.id}`);
    expect(citiesRes.status).toBe(200);
    expect(citiesRes.body.data).toHaveLength(2);
    expect(citiesRes.body.data.map((c) => c.name)).toEqual(
      expect.arrayContaining(['Gondar', 'Woldia'])
    );

    const specRes = await request(app).get('/api/v1/specialties?search=Cardio');
    expect(specRes.status).toBe(200);
    expect(specRes.body.data).toHaveLength(1);
    expect(specRes.body.data[0].name).toBe('Cardiology');
  });

  test('lists only verified facilities and doctors, supports filters, and returns 404 for unknown IDs', async () => {
    const [region] = await db('regions').insert({ name: 'Amhara' }).returning('*');
    const [city] = await db('cities')
      .insert({ name: 'Gondar', region_id: region.id })
      .returning('*');
    const [specialty] = await db('specialties')
      .insert({ name: 'Internal Medicine' })
      .returning('*');

    const [verifiedFacility] = await db('facilities')
      .insert({
        name: 'Gondar Referral Hospital',
        type: 'hospital',
        city_id: city.id,
        address: 'Piazza, Gondar',
        phone: '+251581110001',
        status: 'verified',
      })
      .returning('*');

    await db('facilities').insert({
      name: 'Unverified Clinic',
      type: 'clinic',
      city_id: city.id,
      address: 'Draft Street',
      phone: '+251581110002',
      status: 'pending',
    });

    const [docUser] = await db('users')
      .insert({
        phone: '+251911000099',
        email: 'dr.abebe@example.com',
        password_hash: 'hashed_test_password',
        role: 'doctor',
        status: 'active',
      })
      .returning('*');

    const [verifiedDoctor] = await db('doctors')
      .insert({
        user_id: docUser.id,
        first_name: 'Abebe',
        last_name: 'Tadesse',
        specialty_id: specialty.id,
        license_no: 'ETH-MED-1001',
        bio: 'Senior physician',
        verification_status: 'verified',
      })
      .returning('*');

    await db('doctor_facilities').insert({
      doctor_id: verifiedDoctor.id,
      facility_id: verifiedFacility.id,
    });

    const facRes = await request(app).get(`/api/v1/facilities?cityId=${city.id}`);
    expect(facRes.status).toBe(200);
    expect(facRes.body.data.items).toHaveLength(1);
    expect(facRes.body.data.items[0].name).toBe('Gondar Referral Hospital');

    const facDetailRes = await request(app).get(`/api/v1/facilities/${verifiedFacility.id}`);
    expect(facDetailRes.status).toBe(200);
    expect(facDetailRes.body.data.doctors).toHaveLength(1);
    expect(facDetailRes.body.data.doctors[0].last_name).toBe('Tadesse');

    const docRes = await request(app).get(`/api/v1/doctors?specialtyId=${specialty.id}`);
    expect(docRes.status).toBe(200);
    expect(docRes.body.data.items).toHaveLength(1);
    expect(docRes.body.data.items[0].license_no).toBe('ETH-MED-1001');

    const docDetailRes = await request(app).get(`/api/v1/doctors/${verifiedDoctor.id}`);
    expect(docDetailRes.status).toBe(200);
    expect(docDetailRes.body.data.facilities).toHaveLength(1);

    const missingRes = await request(app).get('/api/v1/facilities/00000000-0000-0000-0000-000000000000');
    expect(missingRes.status).toBe(404);
  });
});