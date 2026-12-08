// migrations/20260101000800_notifications_reviews_complaints.js
exports.up = async (knex) => {
  await knex.schema.createTable('notifications', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('type', 60).notNullable();
    t.jsonb('payload').notNullable().defaultTo('{}');
    t.timestamp('read_at', { useTz: true });
    t.timestamp('sent_at', { useTz: true });
    t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw(`CREATE INDEX idx_notif_user_read ON notifications(user_id, read_at);`);

  await knex.schema.createTable('device_tokens', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('fcm_token', 500).notNullable().unique();
    t.timestamp('last_seen_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('reviews', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('appointment_id').notNullable().unique()
      .references('id').inTable('appointments').onDelete('RESTRICT'); // BR-17 one per appt
    t.uuid('patient_id').notNullable().references('user_id').inTable('patients').onDelete('RESTRICT');
    t.smallint('rating').notNullable();
    t.text('comment');
    t.timestamp('editable_until', { useTz: true }).notNullable(); // BR-17 7 days
    t.timestamps(true, true);
    t.check('rating BETWEEN 1 AND 5', [], 'chk_review_rating');
  });

  await knex.schema.createTable('complaints', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('subject', 200).notNullable();
    t.text('body').notNullable();
    t.string('status', 30).notNullable().defaultTo('open');
    t.uuid('handled_by').references('id').inTable('users').onDelete('SET NULL');
    t.text('resolution_note');
    t.timestamps(true, true);
  });
};
exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('complaints');
  await knex.schema.dropTableIfExists('reviews');
  await knex.schema.dropTableIfExists('device_tokens');
  await knex.schema.dropTableIfExists('notifications');
};