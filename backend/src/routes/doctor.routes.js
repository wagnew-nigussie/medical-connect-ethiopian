const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  idParamValidator,
  updateProfileValidator,
  availabilityValidator,
  timeOffValidator,
} = require('../validators/doctor.validator');
const doctorController = require('../controllers/doctor.controller');

const router = express.Router();

router.use(authenticate, authorize('doctor'));

router.get('/overview', doctorController.overview);
router.get('/profile', doctorController.profile);
router.patch('/profile', updateProfileValidator, validate, doctorController.updateProfile);

router.get('/availability', doctorController.listAvailability);
router.post('/availability', availabilityValidator, validate, doctorController.addAvailability);
router.delete(
  '/availability/:id',
  idParamValidator,
  validate,
  doctorController.removeAvailability
);

router.get('/time-off', doctorController.listTimeOff);
router.post('/time-off', timeOffValidator, validate, doctorController.addTimeOff);
router.delete('/time-off/:id', idParamValidator, validate, doctorController.removeTimeOff);

module.exports = router;
