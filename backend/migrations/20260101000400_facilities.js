// migrations/20260101000400_facilities.js
exports.up = async (knex) => {
  await knex.raw(`CREATE TYPE facility_type AS ENUM ('hospital','clinic','health_center');`);
  await knex.raw(`CREATE TYPE facility_status AS ENUM ('pending','verified','rejected','suspended');`);

  await knex.schema.createTable('facilities', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 200).notNullable();
    t.specificType('type', 'facility_type').notNullable();
    t.uuid('city_id').notNullable().references('id').inTable('cities').onDelete('RESTRICT');
    t.string('address', 300).notNullable();
    t.decimal('lat', 9, 6);
    t.decimal('lng', 9, 6);
    t.string('phone', 30);
    t.specificType('status', 'facility_status').notNullable().defaultTo('pending');
    t.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamp('verified_at', { useTz: true });
    t.uuid('verified_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });
  await knex.raw(`CREATE INDEX idx_facilities_status ON facilities(status);`);
  await knex.raw(`CREATE INDEX idx_facilities_city ON facilities(city_id);`);

  // BR-05: facility admin linked to exactly one facility (unique user_id)
  await knex.schema.createTable('facility_administrators', (t) => {
    t.uuid('user_id').primary().references('id').inTable('users').onDelete('RESTRICT');
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');
    t.timestamps(true, true);
  });

  await knex.schema.createTable('departments', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');
    t.string('name', 150).notNullable();
    t.text('description');
    t.timestamps(true, true);
    t.unique(['facility_id', 'name']);
  });

  await knex.schema.createTable('services', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');
    t.uuid('department_id').references('id').inTable('departments').onDelete('SET NULL');
    t.string('name', 150).notNullable();
    t.text('description');
    t.timestamps(true, true);
  });

  // Verification documents (BR-03, SO-7)
  await knex.schema.createTable('facility_documents', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');
    t.string('doc_type', 60).notNullable();
    t.string('file_url', 500).notNullable();
    t.timestamp('uploaded_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('facility_documents');
  await knex.schema.dropTableIfExists('services');
  await knex.schema.dropTableIfExists('departments');
  await knex.schema.dropTableIfExists('facility_administrators');
  await knex.schema.dropTableIfExists('facilities');
  await knex.raw('DROP TYPE IF EXISTS facility_status;');
  await knex.raw('DROP TYPE IF EXISTS facility_type;');
};