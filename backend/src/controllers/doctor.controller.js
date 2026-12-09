const asyncHandler = require('../utils/asyncHandler');
const doctorService = require('../services/doctor.service');

const profile = asyncHandler(async (req, res) => {
  const data = await doctorService.getProfile(req.user.id);
  res.status(200).json({ success: true, data });
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await doctorService.updateProfile(req.user.id, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

const overview = asyncHandler(async (req, res) => {
  const data = await doctorService.getOverview(req.user.id);
  res.status(200).json({ success: true, data });
});

const listAvailability = asyncHandler(async (req, res) => {
  const data = await doctorService.listAvailability(req.user.id);
  res.status(200).json({ success: true, data });
});

const addAvailability = asyncHandler(async (req, res) => {
  const data = await doctorService.addAvailability(req.user.id, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const removeAvailability = asyncHandler(async (req, res) => {
  const data = await doctorService.removeAvailability(req.user.id, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

const listTimeOff = asyncHandler(async (req, res) => {
  const data = await doctorService.listTimeOff(req.user.id);
  res.status(200).json({ success: true, data });
});

const addTimeOff = asyncHandler(async (req, res) => {
  const data = await doctorService.addTimeOff(req.user.id, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const removeTimeOff = asyncHandler(async (req, res) => {
  const data = await doctorService.removeTimeOff(req.user.id, req.params.id, req.ip);
  res.status(200).json({ success: true, data });
});

module.exports = {
  profile,
  updateProfile,
  overview,
  listAvailability,
  addAvailability,
  removeAvailability,
  listTimeOff,
  addTimeOff,
  removeTimeOff,
};
