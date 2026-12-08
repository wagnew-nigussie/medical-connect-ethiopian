// migrations/20260101000300_users.js
exports.up = async (knex) => {
  await knex.raw(`CREATE TYPE user_role AS ENUM ('patient','doctor','facility_admin','sysadmin');`);
  await knex.raw(`CREATE TYPE user_status AS ENUM ('active','suspended','pending');`);

  await knex.schema.createTable('users', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('phone', 20).notNullable().unique();   // BR-02
    t.string('email', 255).unique();                // BR-02 optional, unique if present
    t.string('password_hash', 255).notNullable();
    t.specificType('role', 'user_role').notNullable(); // BR-01 one role
    t.specificType('status', 'user_status').notNullable().defaultTo('active');
    t.integer('failed_attempts').notNullable().defaultTo(0); // BR-22
    t.timestamp('locked_until', { useTz: true });
    t.timestamps(true, true);
  });

  // Patients 1:1
  await knex.schema.createTable('patients', (t) => {
    t.uuid('user_id').primary().references('id').inTable('users').onDelete('RESTRICT');
    t.string('first_name', 120).notNullable();
    t.string('last_name', 120).notNullable();
    t.date('date_of_birth');
    t.string('gender', 20);
    t.timestamps(true, true);
  });

  // Refresh tokens (hashed)
  await knex.schema.createTable('refresh_tokens', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('token_hash', 255).notNullable().unique();
    t.timestamp('expires_at', { useTz: true }).notNullable();
    t.timestamp('revoked_at', { useTz: true });
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('refresh_tokens');
  await knex.schema.dropTableIfExists('patients');
  await knex.schema.dropTableIfExists('users');
  await knex.raw('DROP TYPE IF EXISTS user_status;');
  await knex.raw('DROP TYPE IF EXISTS user_role;');
};