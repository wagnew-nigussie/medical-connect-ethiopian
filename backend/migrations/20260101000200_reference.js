// migrations/20260101000200_reference.js
exports.up = async (knex) => {
  await knex.schema.createTable('regions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 120).notNullable().unique();
    t.timestamps(true, true);
  });

  await knex.schema.createTable('cities', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 120).notNullable();
    t.uuid('region_id').notNullable().references('id').inTable('regions').onDelete('RESTRICT');
    t.timestamps(true, true);
    t.unique(['name', 'region_id']);
  });

  await knex.schema.createTable('specialties', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name', 120).notNullable().unique();
    t.timestamps(true, true);
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('specialties');
  await knex.schema.dropTableIfExists('cities');
  await knex.schema.dropTableIfExists('regions');
};