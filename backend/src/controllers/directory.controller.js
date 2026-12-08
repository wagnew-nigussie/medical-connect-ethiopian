const asyncHandler = require('../utils/asyncHandler');
const directoryService = require('../services/directory.service');

const regions = asyncHandler(async (_req, res) => {
  const data = await directoryService.getRegions();
  res.status(200).json({ success: true, data });
});

const cities = asyncHandler(async (req, res) => {
  const data = await directoryService.getCities(req.query);
  res.status(200).json({ success: true, data });
});

const specialties = asyncHandler(async (req, res) => {
  const data = await directoryService.getSpecialties(req.query);
  res.status(200).json({ success: true, data });
});

const facilities = asyncHandler(async (req, res) => {
  const data = await directoryService.getFacilities(req.query);
  res.status(200).json({ success: true, data });
});

const facilityById = asyncHandler(async (req, res) => {
  const data = await directoryService.getFacilityById(req.params.id);
  res.status(200).json({ success: true, data });
});

const doctors = asyncHandler(async (req, res) => {
  const data = await directoryService.getDoctors(req.query);
  res.status(200).json({ success: true, data });
});

const doctorById = asyncHandler(async (req, res) => {
  const data = await directoryService.getDoctorById(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  regions,
  cities,
  specialties,
  facilities,
  facilityById,
  doctors,
  doctorById,
};