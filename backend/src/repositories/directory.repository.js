const db = require('../config/db');

async function listRegions() {
  return db('regions').select('id', 'name').orderBy('name', 'asc');
}

async function listCities({ regionId, search } = {}) {
  const query = db('cities as c')
    .leftJoin('regions as r', 'c.region_id', 'r.id')
    .select(
      'c.id',
      'c.name',
      'c.region_id',
      'r.name as region_name'
    )
    .orderBy('c.name', 'asc');

  if (regionId) {
    query.where('c.region_id', regionId);
  }
  if (search) {
    query.whereILike('c.name', `%${search.trim()}%`);
  }

  return query;
}

async function listSpecialties({ search } = {}) {
  const query = db('specialties')
    .select('id', 'name')
    .orderBy('name', 'asc');

  if (search) {
    query.whereILike('name', `%${search.trim()}%`);
  }

  return query;
}

async function listFacilities({ cityId, regionId, type, specialtyId, search, limit, offset } = {}) {
  const baseQuery = db('facilities as f')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .leftJoin('regions as r', 'c.region_id', 'r.id')
    .where('f.status', 'verified');

  if (cityId) {
    baseQuery.where('f.city_id', cityId);
  }
  if (regionId) {
    baseQuery.where('c.region_id', regionId);
  }
  if (type) {
    baseQuery.where('f.type', type);
  }
  if (specialtyId) {
    baseQuery.whereExists(function filterBySpecialty() {
      this.select('*')
        .from('doctor_facilities as df')
        .join('doctors as d', 'df.doctor_id', 'd.id')
        .whereRaw('df.facility_id = f.id')
        .andWhere('d.specialty_id', specialtyId)
        .andWhere('d.verification_status', 'verified');
    });
  }
  if (search) {
    const pattern = `%${search.trim()}%`;
    baseQuery.where(function searchFacility() {
      this.whereILike('f.name', pattern)
        .orWhereILike('f.address', pattern)
        .orWhereILike('c.name', pattern);
    });
  }

  const [{ count }] = await baseQuery.clone().count({ count: '*' });

  const items = await baseQuery
    .clone()
    .select(
      'f.id',
      'f.name',
      'f.type',
      'f.city_id',
      'c.name as city_name',
      'c.region_id',
      'r.name as region_name',
      'f.address',
      'f.lat',
      'f.lng',
      'f.phone',
      'f.status',
      'f.verified_at'
    )
    .orderBy('f.name', 'asc')
    .limit(limit)
    .offset(offset);

  return { items, total: Number(count) || 0 };
}

async function findFacilityById(id) {
  const facility = await db('facilities as f')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .leftJoin('regions as r', 'c.region_id', 'r.id')
    .select(
      'f.id',
      'f.name',
      'f.type',
      'f.city_id',
      'c.name as city_name',
      'c.region_id',
      'r.name as region_name',
      'f.address',
      'f.lat',
      'f.lng',
      'f.phone',
      'f.status',
      'f.verified_at'
    )
    .where('f.id', id)
    .andWhere('f.status', 'verified')
    .first();

  if (!facility) return null;

  const doctors = await db('doctor_facilities as df')
    .join('doctors as d', 'df.doctor_id', 'd.id')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .select(
      'd.id',
      'd.first_name',
      'd.last_name',
      'd.specialty_id',
      's.name as specialty_name',
      'd.bio',
      'd.verification_status'
    )
    .where('df.facility_id', id)
    .andWhere('d.verification_status', 'verified')
    .orderBy('d.last_name', 'asc');

  return { ...facility, doctors };
}

async function listDoctors({ specialtyId, facilityId, cityId, search, limit, offset } = {}) {
  const baseQuery = db('doctors as d')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .where('d.verification_status', 'verified');

  if (specialtyId) {
    baseQuery.where('d.specialty_id', specialtyId);
  }
  if (facilityId || cityId) {
    baseQuery.whereExists(function filterByFacilityOrCity() {
      this.select('*')
        .from('doctor_facilities as df')
        .join('facilities as f', 'df.facility_id', 'f.id')
        .whereRaw('df.doctor_id = d.id')
        .andWhere('f.status', 'verified');
      if (facilityId) {
        this.andWhere('f.id', facilityId);
      }
      if (cityId) {
        this.andWhere('f.city_id', cityId);
      }
    });
  }
  if (search) {
    const pattern = `%${search.trim()}%`;
    baseQuery.where(function searchDoctor() {
      this.whereILike('d.first_name', pattern)
        .orWhereILike('d.last_name', pattern)
        .orWhereILike('s.name', pattern);
    });
  }

  const [{ count }] = await baseQuery.clone().count({ count: '*' });

  const items = await baseQuery
    .clone()
    .select(
      'd.id',
      'd.first_name',
      'd.last_name',
      'd.specialty_id',
      's.name as specialty_name',
      'd.license_no',
      'd.bio',
      'd.verification_status',
      'd.verified_at'
    )
    .orderBy('d.last_name', 'asc')
    .orderBy('d.first_name', 'asc')
    .limit(limit)
    .offset(offset);

  return { items, total: Number(count) || 0 };
}

async function findDoctorById(id) {
  const doctor = await db('doctors as d')
    .leftJoin('specialties as s', 'd.specialty_id', 's.id')
    .select(
      'd.id',
      'd.first_name',
      'd.last_name',
      'd.specialty_id',
      's.name as specialty_name',
      'd.license_no',
      'd.bio',
      'd.verification_status',
      'd.verified_at'
    )
    .where('d.id', id)
    .andWhere('d.verification_status', 'verified')
    .first();

  if (!doctor) return null;

  const facilities = await db('doctor_facilities as df')
    .join('facilities as f', 'df.facility_id', 'f.id')
    .leftJoin('cities as c', 'f.city_id', 'c.id')
    .select(
      'f.id',
      'f.name',
      'f.type',
      'f.city_id',
      'c.name as city_name',
      'f.address',
      'f.phone'
    )
    .where('df.doctor_id', id)
    .andWhere('f.status', 'verified')
    .orderBy('f.name', 'asc');

  return { ...doctor, facilities };
}

module.exports = {
  listRegions,
  listCities,
  listSpecialties,
  listFacilities,
  findFacilityById,
  listDoctors,
  findDoctorById,
};