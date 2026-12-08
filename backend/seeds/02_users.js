// seeds/02_users.js
const bcrypt = require('bcryptjs');

exports.seed = async (knex) => {
  await knex('patients').del();
  await knex('facility_administrators').del();
  await knex('doctors').del();
  await knex('users').del();

  const hash = (p) => bcrypt.hashSync(p, 10);

  // Sysadmin
  const [sysadmin] = await knex('users').insert({
    phone: '+251900000001', email: 'sysadmin@medconnect.et',
    password_hash: hash('Admin@123'), role: 'sysadmin', status: 'active',
  }).returning('*');

  // Facility admin (verified facility)
  const [fadmin] = await knex('users').insert({
    phone: '+251900000002', email: 'fadmin@medconnect.et',
    password_hash: hash('Admin@123'), role: 'facility_admin', status: 'active',
  }).returning('*');

  // Doctors
  const [doc1User] = await knex('users').insert({
    phone: '+251900000003', email: 'doctor1@medconnect.et',
    password_hash: hash('Doctor@123'), role: 'doctor', status: 'active',
  }).returning('*');
  const [doc2User] = await knex('users').insert({
    phone: '+251900000004', email: 'doctor2@medconnect.et',
    password_hash: hash('Doctor@123'), role: 'doctor', status: 'active',
  }).returning('*');

  // Patients
  const [p1] = await knex('users').insert({
    phone: '+251900000005', email: 'patient1@medconnect.et',
    password_hash: hash('Patient@123'), role: 'patient', status: 'active',
  }).returning('*');
  await knex('users').insert({
    phone: '+251900000006', email: 'patient2@medconnect.et',
    password_hash: hash('Patient@123'), role: 'patient', status: 'active',
  });

  await knex('patients').insert([
    { user_id: p1.id, first_name: 'Abebe', last_name: 'Kebede', gender: 'male' },
  ]);

  // Save refs for next seed via a temp file approach is overkill; we re-query by phone in next seed.
};