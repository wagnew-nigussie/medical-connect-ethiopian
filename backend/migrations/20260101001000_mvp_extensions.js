// migrations/20260101001000_mvp_extensions.js
// Adds the schema required to complete the MVP "all roles" scope:
// password-reset OTPs, facility working hours & closures, richer reviews and
// complaints, and department activation state. All changes are additive and
// reversible.
exports.up = async (knex) => {
  // --- Users: allow email-only accounts (SRS EP-01 allows phone OR email) ---
  await knex.raw('ALTER TABLE users ALTER COLUMN phone DROP NOT NULL');
  await knex.raw(
    'ALTER TABLE users ADD CONSTRAINT chk_users_identifier CHECK (phone IS NOT NULL OR email IS NOT NULL)'
  );

  // --- Facility profile: free-text description shown in the directory ---
  await knex.schema.alterTable('facilities', (t) => {
    t.text('description');
  });

  // --- One-time codes for password reset / account verification ---
  await knex.schema.createTable('otp_codes', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('purpose', 40).notNullable();
    t.string('code_hash', 255).notNullable();
    t.timestamp('expires_at', { useTz: true }).notNullable();
    t.timestamp('consumed_at', { useTz: true });
    t.integer('attempts').notNullable().defaultTo(0);
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    t.index(['user_id', 'purpose']);
  });

  // --- Facility working hours (one row per weekday) ---
  await knex.schema.createTable('facility_hours', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('CASCADE');
    t.smallint('weekday').notNullable();
    t.time('open_time').notNullable();
    t.time('close_time').notNullable();
    t.boolean('is_closed').notNullable().defaultTo(false);
    t.timestamps(true, true);
    t.unique(['facility_id', 'weekday']);
    t.check('weekday >= 0 AND weekday <= 6', [], 'chk_facility_hours_weekday');
  });

  // --- Facility closures / holidays ---
  await knex.schema.createTable('facility_closures', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('CASCADE');
    t.timestamp('start_at', { useTz: true }).notNullable();
    t.timestamp('end_at', { useTz: true }).notNullable();
    t.text('reason');
    t.timestamps(true, true);
    t.check('end_at > start_at', [], 'chk_facility_closure_order');
  });

  // --- Departments can be deactivated instead of deleted ---
  await knex.schema.alterTable('departments', (t) => {
    t.boolean('is_active').notNullable().defaultTo(true);
  });

  // --- Reviews: separate doctor and facility ratings (SRS EP-30) ---
  await knex.schema.alterTable('reviews', (t) => {
    t.smallint('doctor_rating');
    t.smallint('facility_rating');
  });
  await knex('reviews').update({
    doctor_rating: knex.raw('rating'),
    facility_rating: knex.raw('rating'),
  });
  await knex.raw(
    'ALTER TABLE reviews ADD CONSTRAINT chk_review_doctor_rating CHECK (doctor_rating IS NULL OR doctor_rating BETWEEN 1 AND 5)'
  );
  await knex.raw(
    'ALTER TABLE reviews ADD CONSTRAINT chk_review_facility_rating CHECK (facility_rating IS NULL OR facility_rating BETWEEN 1 AND 5)'
  );

  // --- Complaints: category and polymorphic target (SRS EP-34) ---
  await knex.schema.alterTable('complaints', (t) => {
    t.string('category', 50);
    t.string('target_type', 50);
    t.uuid('target_id');
  });
};

exports.down = async (knex) => {
  await knex.schema.alterTable('complaints', (t) => {
    t.dropColumn('category');
    t.dropColumn('target_type');
    t.dropColumn('target_id');
  });

  await knex.raw('ALTER TABLE reviews DROP CONSTRAINT IF EXISTS chk_review_facility_rating');
  await knex.raw('ALTER TABLE reviews DROP CONSTRAINT IF EXISTS chk_review_doctor_rating');
  await knex.schema.alterTable('reviews', (t) => {
    t.dropColumn('doctor_rating');
    t.dropColumn('facility_rating');
  });

  await knex.schema.alterTable('departments', (t) => {
    t.dropColumn('is_active');
  });

  await knex.schema.dropTableIfExists('facility_closures');
  await knex.schema.dropTableIfExists('facility_hours');
  await knex.schema.dropTableIfExists('otp_codes');

  await knex.schema.alterTable('facilities', (t) => {
    t.dropColumn('description');
  });

  await knex.raw('ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_identifier');
  await knex.raw('ALTER TABLE users ALTER COLUMN phone SET NOT NULL');
};
