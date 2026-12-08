// migrations/20260101000900_audit_config_refresh.js
exports.up = async (knex) => {
  await knex.schema.createTable('audit_logs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('actor_id').references('id').inTable('users').onDelete('SET NULL');
    t.string('action', 100).notNullable();
    t.string('entity', 60).notNullable();
    t.uuid('entity_id');
    t.jsonb('meta').notNullable().defaultTo('{}');
    t.string('ip', 60);
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw(`CREATE INDEX idx_audit_entity ON audit_logs(entity, entity_id);`);
  await knex.raw(`CREATE INDEX idx_audit_actor  ON audit_logs(actor_id, created_at);`);

  await knex.schema.createTable('system_config', (t) => {
    t.string('key', 80).primary();
    t.jsonb('value').notNullable();
    t.uuid('updated_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // Seed configurable defaults from BR-09/10/11/13 (provisional; Appendix A may change)
  await knex('system_config').insert([
    { key: 'booking.min_advance_hours',  value: JSON.stringify(2)  },   // BR-09
    { key: 'booking.max_advance_days',   value: JSON.stringify(30) },   // BR-09
    { key: 'booking.max_future_per_patient', value: JSON.stringify(5) },// BR-10
    { key: 'booking.pending_expiry_hours', value: JSON.stringify(24) },// BR-11
    { key: 'booking.cancel_min_hours',   value: JSON.stringify(2)  },  // BR-13
    { key: 'booking.max_reschedules',    value: JSON.stringify(2)  },  // BR-14
    { key: 'auth.lock_after_attempts',   value: JSON.stringify(5)  },  // BR-22
    { key: 'auth.lock_minutes',          value: JSON.stringify(15) },  // BR-22
  ]);
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('system_config');
  await knex.schema.dropTableIfExists('audit_logs');
};