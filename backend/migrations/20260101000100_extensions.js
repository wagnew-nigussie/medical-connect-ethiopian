// migrations/20260101000100_extensions.js
exports.up = async (knex) => {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "pgcrypto";'); // gen_random_uuid()
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "btree_gist";'); // for EXCLUDE on (patient_id, tstzrange)
};
exports.down = async (knex) => {
  await knex.raw('DROP EXTENSION IF EXISTS "btree_gist";');
  await knex.raw('DROP EXTENSION IF EXISTS "pgcrypto";');
};