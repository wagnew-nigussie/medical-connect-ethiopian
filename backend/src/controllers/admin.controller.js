// src/controllers/admin.controller.js
const asyncHandler = require('../utils/asyncHandler');
const adminService = require('../services/admin.service');

const overview = asyncHandler(async (_req, res) => {
  const data = await adminService.getOverview();
  res.status(200).json({ success: true, data });
});

const users = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query);
  res.status(200).json({ success: true, data });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const data = await adminService.updateUserStatus(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  res.status(200).json({ success: true, data });
});

const verifyDoctor = asyncHandler(async (req, res) => {
  const data = await adminService.verifyDoctor(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  res.status(200).json({ success: true, data });
});

const verifyFacility = asyncHandler(async (req, res) => {
  const data = await adminService.verifyFacility(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  res.status(200).json({ success: true, data });
});

const facilities = asyncHandler(async (req, res) => {
  const data = await adminService.listFacilities(req.query);
  res.status(200).json({ success: true, data });
});

const doctors = asyncHandler(async (req, res) => {
  const data = await adminService.listDoctors(req.query);
  res.status(200).json({ success: true, data });
});

const createReference = asyncHandler(async (req, res) => {
  const data = await adminService.createReference(req.user, req.body, req.ip);
  res.status(201).json({ success: true, data });
});

const auditLogs = asyncHandler(async (req, res) => {
  const data = await adminService.listAuditLogs(req.query);
  res.status(200).json({ success: true, data });
});

module.exports = {
  overview,
  users,
  updateUserStatus,
  verifyDoctor,
  verifyFacility,
  facilities,
  doctors,
  createReference,
  auditLogs,
};