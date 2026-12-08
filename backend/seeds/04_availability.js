// seeds/04_availability.js
exports.seed = async (knex) => {
  await knex('doctor_availability').del();
  await knex('doctor_time_off').del();

  const f1 = await knex('facilities').where({ name: 'Bethel General Hospital' }).first();
  const docs = await knex('doctors').select('*');

  for (const d of docs) {
    for (let wd = 1; wd <= 5; wd++) { // Mon–Fri
      await knex('doctor_availability').insert([
        { doctor_id: d.id, facility_id: f1.id, weekday: wd,
          start_time: '09:00', end_time: '12:00', slot_minutes: 30 },
        { doctor_id: d.id, facility_id: f1.id, weekday: wd,
          start_time: '14:00', end_time: '17:00', slot_minutes: 30 },
      ]);
    }
  }
};