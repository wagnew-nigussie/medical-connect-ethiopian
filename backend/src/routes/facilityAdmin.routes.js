const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  updateFacilityValidator,
  departmentIdValidator,
  createDepartmentValidator,
  updateDepartmentValidator,
  addDoctorValidator,
  hoursValidator,
  closureIdValidator,
  createClosureValidator,
  listDepartmentsValidator,
} = require('../validators/facility.validator');
const facilityController = require('../controllers/facility.controller');

const router = express.Router();

router.use(authenticate, authorize('facility_admin'));

router.get('/overview', facilityController.overview);
router.get('/facility', facilityController.getOwnFacility);
router.put('/facility', updateFacilityValidator, validate, facilityController.updateOwnFacility);

router.get('/departments', listDepartmentsValidator, validate, facilityController.listDepartments);
router.post('/departments', createDepartmentValidator, validate, facilityController.createDepartment);
router.put(
  '/departments/:id',
  updateDepartmentValidator,
  validate,
  facilityController.updateDepartment
);
router.delete(
  '/departments/:id',
  departmentIdValidator,
  validate,
  facilityController.deactivateDepartment
);

router.get('/doctors', facilityController.listDoctors);
router.post('/doctors', addDoctorValidator, validate, facilityController.addDoctor);

router.get('/hours', facilityController.getHours);
router.put('/hours', hoursValidator, validate, facilityController.setHours);

router.get('/closures', facilityController.listClosures);
router.post('/closures', createClosureValidator, validate, facilityController.addClosure);
router.delete('/closures/:id', closureIdValidator, validate, facilityController.removeClosure);

module.exports = router;
