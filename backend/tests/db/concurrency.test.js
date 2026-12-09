const {
  createTestDb,
  ensureMigrations,
  getTableColumns,
  findFirstId,
  ensureReferenceData,
  insertExisting,
  cleanTables,
  closeTestDb,
} = require('./setup');

function buildPayload(cols, data = {}) {
  const payload = {};
  for (const [key, value] of Object.entries(data)) {
    if (cols.has(key) && value !== undefined) {
      payload[key] = value;
    }
  }
  return payload;
}

describe('SO-3: Slot Booking Concurrency (100 parallel requests)', () => {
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

  test('allows exactly 1 active booking out of 100 concurrent attempts for one slot', async () => {
    const cityId = await findFirstId(db, ['cities', 'locations']);
    const specId = await findFirstId(db, [
      'specialties',
      'specializations',
      'specialty_types',
      'reference_items',
    ]);

    const [docUser] = await insertExisting(db, 'users', {
      role: 'doctor',
      phone: '+251911100000',
      password_hash: '$2b$10$abcdefghijklmnopqrstuvwxzy1234567890123456789012',
      status: 'active',
    });

    const doctorUserId = docUser.id;

    const [doctorRow] = await insertExisting(db, 'doctors', {
      user_id: doctorUserId,
      first_name: 'Dawit',
      last_name: 'Mekonnen',
      full_name: 'Dr. Dawit Mekonnen',
      specialization_id: specId,
      licence_number: 'LIC-CONC-001',
      license_number: 'LIC-CONC-001',
      verification_status: 'verified',
    });

    const doctorId = (doctorRow && doctorRow.id) || doctorUserId;

    const [facility] = await insertExisting(db, 'facilities', {
      name: 'Woldia Concurrent Clinic',
      type: 'clinic',
      facility_type: 'clinic',
      city_id: cityId,
      address: 'Main Road, Woldia',
      licence_number: 'FAC-CONC-001',
      license_number: 'FAC-CONC-001',
      licence_document_url: 'https://example.com/fac-licence.pdf',
      license_document_url: 'https://example.com/fac-licence.pdf',
      verification_status: 'active',
    });

    const facilityId = facility.id;

    const [docFac] = await insertExisting(db, 'doctor_facilities', {
      doctor_id: doctorId,
      facility_id: facilityId,
      is_active: true,
    });

    const doctorFacilityId = docFac ? docFac.id : undefined;

    const patientIds = [];
    for (let i = 0; i < 100; i += 1) {
      const phone = `+251912${String(i).padStart(6, '0')}`;
      const [pUser] = await insertExisting(db, 'users', {
        role: 'patient',
        phone,
        password_hash: '$2b$10$abcdefghijklmnopqrstuvwxzy1234567890123456789012',
        status: 'active',
      });

      const pUserId = pUser.id;
      const [pRow] = await insertExisting(db, 'patients', {
        user_id: pUserId,
        first_name: `Patient${i + 1}`,
        last_name: 'Tester',
        full_name: `Patient ${i + 1}`,
        city_id: cityId,
      });

      patientIds.push((pRow && pRow.id) || pUserId);
    }

    const startAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    const endAt = new Date(Date.now() + 72 * 3600 * 1000 + 30 * 60 * 1000).toISOString();

    const apptCols = await getTableColumns(db, 'appointments');

    const attempts = patientIds.map((patientId, idx) => {
      const row = buildPayload(apptCols, {
        reference_code: `REF${String(idx + 1).padStart(7, '0')}`,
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

      return db('appointments')
        .insert(row)
        .then(() => ({ ok: true }))
        .catch((err) => ({ ok: false, err }));
    });

    const results = await Promise.all(attempts);
    const succeeded = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok).length;

    if (succeeded !== 1) {
      const firstErr = results.find((r) => r.err)?.err;
      console.error('Concurrency insert sample error:', firstErr?.message || firstErr);
    }

    expect(succeeded).toBe(1);
    expect(failed).toBe(99);

    const slotQuery = db('appointments').whereIn('status', ['pending', 'approved']);

    if (apptCols.has('doctor_facility_id')) {
      slotQuery.andWhere('doctor_facility_id', doctorFacilityId);
    } else if (apptCols.has('doctor_id')) {
      slotQuery.andWhere('doctor_id', doctorId);
    }

    if (apptCols.has('start_at')) {
      slotQuery.andWhere('start_at', startAt);
    } else if (apptCols.has('slot_start')) {
      slotQuery.andWhere('slot_start', startAt);
    }

    const activeRows = await slotQuery;
    expect(activeRows).toHaveLength(1);
  });
});