// migrations/20260101000600_availability.js
exports.up = async (knex) => {
  await knex.schema.createTable('doctor_availability', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('doctor_id').notNullable().references('id').inTable('doctors').onDelete('RESTRICT');
    t.uuid('facility_id').notNullable().references('id').inTable('facilities').onDelete('RESTRICT');
    t.smallint('weekday').notNullable(); // 0=Sunday .. 6=Saturday
    t.time('start_time').notNullable();
    t.time('end_time').notNullable();
    t.integer('slot_minutes').notNullable().defaultTo(30);
    t.timestamps(true, true);
    t.check('weekday >= 0 AND weekday <= 6', [], 'chk_avail_weekday');
    t.check('end_time > start_time', [], 'chk_avail_time_order');
    t.check('slot_minutes > 0', [], 'chk_avail_slot_minutes');
    t.unique(['doctor_id', 'facility_id', 'weekday', 'start_time', 'end_time']);
  });

  await knex.schema.createTable('doctor_time_off', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('doctor_id').notNullable().references('id').inTable('doctors').onDelete('RESTRICT');
    t.timestamp('start_at', { useTz: true }).notNullable();
    t.timestamp('end_at', { useTz: true }).notNullable();
    t.text('reason');
    t.timestamps(true, true);
    t.check('end_at > start_at', [], 'chk_timeoff_order');
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('doctor_time_off');
  await knex.schema.dropTableIfExists('doctor_availability');
};