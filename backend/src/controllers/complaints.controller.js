const asyncHandler = require('../utils/asyncHandler');
const complaintsService = require('../services/complaints.service');

const create = asyncHandler(async (req, res) => {
  const data = await complaintsService.createComplaint(req.user, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const list = asyncHandler(async (req, res) => {
  const data = await complaintsService.listComplaints(req.user, req.query);
  res.status(200).json({ success: true, data });
});

const getById = asyncHandler(async (req, res) => {
  const data = await complaintsService.getComplaintById(req.user, req.params.id);
  res.status(200).json({ success: true, data });
});

const updateStatus = asyncHandler(async (req, res) => {
  const data = await complaintsService.updateComplaintStatus(req.user, req.params.id, req.body, req.ip);
  res.status(200).json({ success: true, data });
});

module.exports = {
  create,
  list,
  getById,
  updateStatus,
};