// seeds/03_facilities_doctors.js
exports.seed = async (knex) => {
  await knex('facility_documents').del();
  await knex('doctor_documents').del();
  await knex('doctor_facilities').del();
  await knex('departments').del();
  await knex('services').del();
  await knex('facilities').del();

  const addis = await knex('cities').where({ name: 'Addis Ababa' }).first();
  const gp = await knex('specialties').where({ name: 'General Practitioner' }).first();
  const cardio = await knex('specialties').where({ name: 'Cardiology' }).first();

  const sysadmin = await knex('users').where({ role: 'sysadmin' }).first();
  const fadmin = await knex('users').where({ role: 'facility_admin' }).first();
  const d1 = await knex('users').where({ phone: '+251900000003' }).first();
  const d2 = await knex('users').where({ phone: '+251900000004' }).first();

  // Verified active facility
  const [f1] = await knex('facilities').insert({
    name: 'Bethel General Hospital', type: 'hospital', city_id: addis.id,
    address: 'Bole, Addis Ababa', status: 'verified',
    verified_at: knex.fn.now(), verified_by: sysadmin.id,
  }).returning('*');

  // Pending facility (for sysadmin verification demo)
  await knex('facilities').insert({
    name: 'New Life Clinic', type: 'clinic', city_id: addis.id,
    address: 'Kirkos, Addis Ababa', status: 'pending',
  });

  await knex('facility_administrators').insert({ user_id: fadmin.id, facility_id: f1.id });

  const [dept] = await knex('departments').insert({
    facility_id: f1.id, name: 'General Medicine',
  }).returning('*');
  await knex('services').insert({
    facility_id: f1.id, department_id: dept.id, name: 'General Consultation',
  });

  const [doc1] = await knex('doctors').insert({
    user_id: d1.id, first_name: 'Selam', last_name: 'Tesfaye',
    specialty_id: gp.id, license_no: 'MD-0001',
    verification_status: 'verified', verified_at: knex.fn.now(), verified_by: sysadmin.id,
  }).returning('*');

  const [doc2] = await knex('doctors').insert({
    user_id: d2.id, first_name: 'Dawit', last_name: 'Alemu',
    specialty_id: cardio.id, license_no: 'MD-0002',
    verification_status: 'verified', verified_at: knex.fn.now(), verified_by: sysadmin.id,
  }).returning('*');

  await knex('doctor_facilities').insert([
    { doctor_id: doc1.id, facility_id: f1.id },
    { doctor_id: doc2.id, facility_id: f1.id },
  ]);
};