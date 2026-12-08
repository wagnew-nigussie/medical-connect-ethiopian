// migrations/20260101000500_doctors.js
exports.up = async (knex) => {
  await knex.raw(`CREATE TYPE doctor_verification AS ENUM ('pending','verified','rejected','suspended');`);

  await knex.schema.createTable('doctors', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('RESTRICT');
    t.string('first_name', 120).notNullable();
    t.string('last_name', 120).notNullable();
    t.uuid('specialty_id').references('id').inTable('specialties').onDelete('SET NULL');
    t.string('license_no', 120).unique();
    t.text('bio');
    t.specificType('verification_status', 'doctor_verification').notNullable().defaultTo('pending');
    t.timestamp('verified_at', { useTz: true });
    t.uuid('verified_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });
  await knex.raw(`CREATE INDEX idx_doctors_verification ON doctors(verification_status);`);

  await knex.schema.createTable('doctor_documents', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('doctor_id').notNullable().references('id').inTable('doctors').onDelete('RESTRICT');
    t.string('doc_type', 60).notNullable();
    t.string('file_url', 500).notNullable();
    t.timestamp('uploaded_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  // many-to-many: doctor works at multiple facilities
  await knex.schema.createTable('doctor_facilities', (t) => {
    t.uuid('doctor_id').notNullable().references('id').inTable('doctors').onDelete('RESTRICT');
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');
    t.primary(['doctor_id', 'facility_id']);
    t.timestamps(true, true);
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('doctor_facilities');
  await knex.schema.dropTableIfExists('doctor_documents');
  await knex.schema.dropTableIfExists('doctors');
  await knex.raw('DROP TYPE IF EXISTS doctor_verification;');
};