const {
  createTestDb,
  ensureMigrations,
  findFirstId,
  ensureReferenceData,
  insertExisting,
  cleanTables,
  closeTestDb,
} = require('./setup');

describe('PostgreSQL Constraints & Business Rules (Phase 3)', () => {
  let db;

  beforeAll(async () => {
    db = createTestDb();
    await ensureMigrations(db);
    await ensureReferenceData(db);
  });

  afterAll(async () => {
    await closeTestDb(db);
  });

  beforeEach(async () => {
    await cleanTables(db, [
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

  async function seedBaseFixture() {
    const cityId = await findFirstId(db, ['cities', 'locations']);
    const specId = await findFirstId(db, [
      'specialties',
      'specializations',
      'specialty_types',
      'reference_items',
    ]);

    const [patientUser] = await insertExisting(db, 'users', {
      role: 'patient',
      phone: '+251911000001',
      password_hash: '$2b$10$abcdefghijklmnopqrstuvwxzy1234567890123456789012',
      status: 'active',
    });

    const patientUserId = patientUser.id;

    const [patientRow] = await insertExisting(db, 'patients', {
      user_id: patientUserId,
      first_name: 'Abebe',
      last_name: 'Bikila',
      full_name: 'Abebe Bikila',
      city_id: cityId,
    });

    const patientId = (patientRow && patientRow.id) || patientUserId;

    const [doctorUser] = await insertExisting(db, 'users', {
      role: 'doctor',
      phone: '+251911000002',
      password_hash: '$2b$10$abcdefghijklmnopqrstuvwxzy1234567890123456789012',
      status: 'active',
    });

    const doctorUserId = doctorUser.id;

    const [doctorRow] = await insertExisting(db, 'doctors', {
      user_id: doctorUserId,
      first_name: 'Selamawit',
      last_name: 'Tadesse',
      full_name: 'Dr. Selamawit Tadesse',
      specialization_id: specId,
      licence_number: 'LIC-TEST-001',
      license_number: 'LIC-TEST-001',
      verification_status: 'verified',
    });

    const doctorId = (doctorRow && doctorRow.id) || doctorUserId;

    const [facility] = await insertExisting(db, 'facilities', {
      name: 'Gondar Test Clinic',
      type: 'clinic',
      facility_type: 'clinic',
      city_id: cityId,
      address: 'Piazza, Gondar',
      licence_number: 'FAC-LIC-001',
      license_number: 'FAC-LIC-001',
      licence_document_url: 'https://example.com/licence.pdf',
      license_document_url: 'https://example.com/licence.pdf',
      verification_status: 'active',
    });

    const facilityId = facility.id;

    const [docFac] = await insertExisting(db, 'doctor_facilities', {
      doctor_id: doctorId,
      facility_id: facilityId,
      is_active: true,
    });

    const doctorFacilityId = docFac ? docFac.id : undefined;

    return {
      patientId,
      patientUserId,
      doctorId,
      doctorUserId,
      facilityId,
      doctorFacilityId,
    };
  }

  test('BR-07/08: prevents two active appointments in the same slot', async () => {
    const { patientId, doctorId, facilityId, doctorFacilityId } = await seedBaseFixture();
    const startAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const endAt = new Date(Date.now() + 24 * 3600 * 1000 + 30 * 60 * 1000).toISOString();

    await insertExisting(db, 'appointments', {
      reference_code: 'APT-000001',
      patient_id: patientId,
      doctor_id: doctorId,
      facility_id: facilityId,
      doctor_facility_id: doctorFacilityId,
      start_at: startAt,
      end_at: endAt,
      slot_start: startAt,
      slot_end: endAt,
      status: 'pending',
    });

    await expect(
      insertExisting(db, 'appointments', {
        reference_code: 'APT-000002',
        patient_id: patientId,
        doctor_id: doctorId,
        facility_id: facilityId,
        doctor_facility_id: doctorFacilityId,
        start_at: startAt,
        end_at: endAt,
        slot_start: startAt,
        slot_end: endAt,
        status: 'approved',
      })
    ).rejects.toThrow();
  });

  test('BR-12: rejects short rejection reason (< 5 chars) when status is rejected', async () => {
    const { patientId, doctorId, facilityId, doctorFacilityId } = await seedBaseFixture();
    const startAt = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const endAt = new Date(Date.now() + 48 * 3600 * 1000 + 30 * 60 * 1000).toISOString();

    await expect(
      insertExisting(db, 'appointments', {
        reference_code: 'APT-000003',
        patient_id: patientId,
        doctor_id: doctorId,
        facility_id: facilityId,
        doctor_facility_id: doctorFacilityId,
        start_at: startAt,
        end_at: endAt,
        slot_start: startAt,
        slot_end: endAt,
        status: 'rejected',
        decision_reason: 'no',
        rejection_reason: 'no',
      })
    ).rejects.toThrow();
  });

  test('BR-17: allows at most one review per appointment', async () => {
    const { patientId, doctorId, facilityId, doctorFacilityId } = await seedBaseFixture();
    const startAt = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
    const endAt = new Date(Date.now() - 47 * 3600 * 1000).toISOString();
    const editableUntil = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    const [appt] = await insertExisting(db, 'appointments', {
      reference_code: 'APT-000004',
      patient_id: patientId,
      doctor_id: doctorId,
      facility_id: facilityId,
      doctor_facility_id: doctorFacilityId,
      start_at: startAt,
      end_at: endAt,
      slot_start: startAt,
      slot_end: endAt,
      status: 'completed',
    });

    const appointmentId = appt.id;

    await insertExisting(db, 'reviews', {
      appointment_id: appointmentId,
      patient_id: patientId,
      doctor_id: doctorId,
      facility_id: facilityId,
      doctor_rating: 5,
      facility_rating: 5,
      rating: 5,
      editable_until: editableUntil,
      comment: 'Great care',
    });

    await expect(
      insertExisting(db, 'reviews', {
        appointment_id: appointmentId,
        patient_id: patientId,
        doctor_id: doctorId,
        facility_id: facilityId,
        doctor_rating: 4,
        facility_rating: 4,
        rating: 4,
        editable_until: editableUntil,
        comment: 'Duplicate review',
      })
    ).rejects.toThrow();
  });
});