const ApiError = require('../utils/apiError');
const { parsePagination, buildPaginatedMeta } = require('../utils/pagination');
const directoryRepo = require('../repositories/directory.repository');

async function getRegions() {
  return directoryRepo.listRegions();
}

async function getCities(filters) {
  return directoryRepo.listCities(filters);
}

async function getSpecialties(filters) {
  return directoryRepo.listSpecialties(filters);
}

async function getFacilities(query) {
  const pagination = parsePagination(query);
  const { items, total } = await directoryRepo.listFacilities({
    cityId: query.cityId,
    regionId: query.regionId,
    type: query.type,
    specialtyId: query.specialtyId,
    search: query.search,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function getFacilityById(id) {
  const facility = await directoryRepo.findFacilityById(id);
  if (!facility) {
    throw ApiError.notFound('Facility not found', 'FACILITY_NOT_FOUND');
  }
  return facility;
}

async function getDoctors(query) {
  const pagination = parsePagination(query);
  const { items, total } = await directoryRepo.listDoctors({
    specialtyId: query.specialtyId,
    facilityId: query.facilityId,
    cityId: query.cityId,
    search: query.search,
    limit: pagination.limit,
    offset: pagination.offset,
  });

  return {
    items,
    meta: buildPaginatedMeta(total, pagination),
  };
}

async function getDoctorById(id) {
  const doctor = await directoryRepo.findDoctorById(id);
  if (!doctor) {
    throw ApiError.notFound('Doctor not found', 'DOCTOR_NOT_FOUND');
  }
  return doctor;
}

module.exports = {
  getRegions,
  getCities,
  getSpecialties,
  getFacilities,
  getFacilityById,
  getDoctors,
  getDoctorById,
};