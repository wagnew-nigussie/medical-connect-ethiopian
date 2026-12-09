// src/routes/admin.routes.js
const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  listUsersValidator,
  updateUserStatusValidator,
  verificationDecisionValidator,
} = require('../validators/admin.validator');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

router.use(authenticate, authorize('sysadmin'));

router.get('/overview', adminController.overview);
router.get('/users', listUsersValidator, validate, adminController.users);
router.patch('/users/:id/status', updateUserStatusValidator, validate, adminController.updateUserStatus);
router.patch('/doctors/:id/verify', verificationDecisionValidator, validate, adminController.verifyDoctor);
router.patch('/facilities/:id/verify', verificationDecisionValidator, validate, adminController.verifyFacility);

module.exports = router;