// src/routes/admin.routes.js
const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  listUsersValidator,
  updateUserStatusValidator,
  verificationDecisionValidator,
  listFacilitiesValidator,
  listDoctorsValidator,
  createReferenceValidator,
  paginationValidator,
} = require('../validators/admin.validator');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

router.use(authenticate, authorize('sysadmin'));

router.get('/overview', adminController.overview);
router.get('/users', listUsersValidator, validate, adminController.users);
router.patch('/users/:id/status', updateUserStatusValidator, validate, adminController.updateUserStatus);

router.get('/facilities', listFacilitiesValidator, validate, adminController.facilities);
router.patch('/facilities/:id/verify', verificationDecisionValidator, validate, adminController.verifyFacility);

router.get('/doctors', listDoctorsValidator, validate, adminController.doctors);
router.patch('/doctors/:id/verify', verificationDecisionValidator, validate, adminController.verifyDoctor);

router.post('/reference', createReferenceValidator, validate, adminController.createReference);
router.get('/audit-logs', paginationValidator, validate, adminController.auditLogs);

module.exports = router;
