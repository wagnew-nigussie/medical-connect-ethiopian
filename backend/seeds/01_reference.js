// seeds/01_reference.js
exports.seed = async (knex) => {
  await knex('cities').del();
  await knex('regions').del();
  await knex('specialties').del();

  const [addis] = await knex('regions').insert({ name: 'Addis Ababa' }).returning('*');
  const [oromia] = await knex('regions').insert({ name: 'Oromia' }).returning('*');

  await knex('cities').insert([
    { name: 'Addis Ababa', region_id: addis.id },
    { name: 'Adama', region_id: oromia.id },
    { name: 'Bishoftu', region_id: oromia.id },
  ]);

  await knex('specialties').insert([
    { name: 'General Practitioner' },
    { name: 'Cardiology' },
    { name: 'Pediatrics' },
    { name: 'Dermatology' },
    { name: 'Obstetrics & Gynecology' },
  ]);
};