// migrations/20260101000700_appointments.js
exports.up = async (knex) => {
  await knex.raw(`
    CREATE TYPE appointment_status AS ENUM (
      'pending','approved','rejected','cancelled','completed','no_show','expired'
    );
  `);

  await knex.schema.createTable('appointments', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('patient_id').notNullable().references('user_id').inTable('patients').onDelete('RESTRICT');
    t.uuid('doctor_id').notNullable().references('id').inTable('doctors').onDelete('RESTRICT');
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');

    t.timestamp('slot_start', { useTz: true }).notNullable();   // BR-21 UTC
    t.timestamp('slot_end',   { useTz: true }).notNullable();
    t.specificType('status', 'appointment_status').notNullable().defaultTo('pending');

    t.text('reason_for_visit');                                   // BR-20 optional only
    t.text('rejection_reason');                                   // BR-12 ≥5 chars enforced by CHECK
    t.text('cancellation_reason');                                // BR-13 optional / BR-15 mandatory at service
    t.text('cancelled_by_reason_text');                           // who/why (facility cancel)

    t.uuid('reschedule_of').references('id').inTable('appointments').onDelete('RESTRICT'); // BR-14
    t.integer('reschedule_count').notNullable().defaultTo(0);     // BR-14 max 2

    t.timestamp('decided_at', { useTz: true });
    t.uuid('decided_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamp('completed_at', { useTz: true });

    t.timestamps(true, true);

    t.check('slot_end > slot_start', [], 'chk_appt_slot_order');
    t.check('reschedule_count >= 0 AND reschedule_count <= 2', [], 'chk_appt_resched_cap'); // BR-14
    // BR-12: rejection_reason must be >=5 chars when status='rejected'
    t.check(
      `(status <> 'rejected') OR (rejection_reason IS NOT NULL AND char_length(rejection_reason) >= 5)`,
      [], 'chk_appt_reject_reason'
    );
  });

  // BR-07/08 — exactly one ACTIVE appointment per slot. Pending reserves the slot.
  await knex.raw(`
    CREATE UNIQUE INDEX uq_appt_active_slot
    ON appointments (doctor_id, facility_id, slot_start)
    WHERE status IN ('pending','approved');
  `);

  // BR-10 — prevent overlapping appointments per patient (only active statuses)
  await knex.raw(`
    ALTER TABLE appointments
    ADD CONSTRAINT ex_appt_patient_no_overlap
    EXCLUDE USING gist (
      patient_id WITH =,
      tstzrange(slot_start, slot_end, '[)') WITH &&
    ) WHERE (status IN ('pending','approved'));
  `);

  await knex.raw(`CREATE INDEX idx_appt_patient_status ON appointments(patient_id, status);`);
  await knex.raw(`CREATE INDEX idx_appt_doctor_slot    ON appointments(doctor_id, slot_start);`);
  await knex.raw(`CREATE INDEX idx_appt_facility_status ON appointments(facility_id, status);`);
  await knex.raw(`CREATE INDEX idx_appt_pending_expiry ON appointments(status, created_at) WHERE status='pending';`);

  // BR-18 — immutable status history, no physical delete
  await knex.schema.createTable('appointment_status_history', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('appointment_id').notNullable().references('id').inTable('appointments').onDelete('RESTRICT');
    t.string('from_status', 30);
    t.string('to_status', 30).notNullable();
    t.uuid('changed_by').references('id').inTable('users').onDelete('SET NULL');
    t.text('reason');
    t.timestamp('changed_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw(`CREATE INDEX idx_appt_history_appt ON appointment_status_history(appointment_id, changed_at);`);
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('appointment_status_history');
  await knex.schema.dropTableIfExists('appointments');
  await knex.raw('DROP TYPE IF EXISTS appointment_status;');
};