const express = require('express');
const authenticate = require('../middleware/auth');
const authorizeRoles = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  complaintIdParamValidator,
  createComplaintValidator,
  updateComplaintStatusValidator,
  listComplaintsValidator,
} = require('../validators/complaints.validator');
const complaintsController = require('../controllers/complaints.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', listComplaintsValidator, validate, complaintsController.list);
router.post('/', createComplaintValidator, validate, complaintsController.create);
router.get('/:id', complaintIdParamValidator, validate, complaintsController.getById);
router.patch(
  '/:id/status',
  authorizeRoles('sysadmin', 'facility_admin'),
  updateComplaintStatusValidator,
  validate,
  complaintsController.updateStatus
);

module.exports = router;