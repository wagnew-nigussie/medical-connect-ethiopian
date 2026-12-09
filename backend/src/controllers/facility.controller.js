const asyncHandler = require('../utils/asyncHandler');
const facilityService = require('../services/facility.service');

const register = asyncHandler(async (req, res) => {
  const data = await facilityService.registerFacility(req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const getOwnFacility = asyncHandler(async (req, res) => {
  const data = await facilityService.getOwnFacility(req.user.id);
  res.status(200).json({ success: true, data });
});

const updateOwnFacility = asyncHandler(async (req, res) => {
  const data = await facilityService.updateOwnFacility(req.user.id, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

const overview = asyncHandler(async (req, res) => {
  const data = await facilityService.getOverview(req.user.id);
  res.status(200).json({ success: true, data });
});

const listDepartments = asyncHandler(async (req, res) => {
  const data = await facilityService.listDepartments(
    req.user.id,
    req.query.includeInactive === 'true'
  );
  res.status(200).json({ success: true, data });
});

const createDepartment = asyncHandler(async (req, res) => {
  const data = await facilityService.createDepartment(req.user.id, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const data = await facilityService.updateDepartment(req.user.id, req.params.id, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

const deactivateDepartment = asyncHandler(async (req, res) => {
  const data = await facilityService.deactivateDepartment(req.user.id, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

const listDoctors = asyncHandler(async (req, res) => {
  const data = await facilityService.listDoctors(req.user.id);
  res.status(200).json({ success: true, data });
});

const addDoctor = asyncHandler(async (req, res) => {
  const data = await facilityService.addDoctor(req.user.id, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const getHours = asyncHandler(async (req, res) => {
  const data = await facilityService.getHours(req.user.id);
  res.status(200).json({ success: true, data });
});

const setHours = asyncHandler(async (req, res) => {
  const data = await facilityService.setHours(req.user.id, req.body.hours, req.ip);
  res.status(200).json({ success: true, data });
});

const listClosures = asyncHandler(async (req, res) => {
  const data = await facilityService.listClosures(req.user.id);
  res.status(200).json({ success: true, data });
});

const addClosure = asyncHandler(async (req, res) => {
  const data = await facilityService.addClosure(req.user.id, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const removeClosure = asyncHandler(async (req, res) => {
  const data = await facilityService.removeClosure(req.user.id, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

module.exports = {
  register,
  getOwnFacility,
  updateOwnFacility,
  overview,
  listDepartments,
  createDepartment,
  updateDepartment,
  deactivateDepartment,
  listDoctors,
  addDoctor,
  getHours,
  setHours,
  listClosures,
  addClosure,
  removeClosure,
};
