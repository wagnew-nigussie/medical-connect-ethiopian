const express = require('express');
const validate = require('../middleware/validate');
const {
  idParamValidator,
  cityListValidator,
  facilityListValidator,
  doctorListValidator,
} = require('../validators/directory.validator');
const directoryController = require('../controllers/directory.controller');

const router = express.Router();

router.get('/regions', directoryController.regions);
router.get('/cities', cityListValidator, validate, directoryController.cities);
router.get('/specialties', directoryController.specialties);
router.get('/facilities', facilityListValidator, validate, directoryController.facilities);
router.get('/facilities/:id', idParamValidator, validate, directoryController.facilityById);
router.get('/doctors', doctorListValidator, validate, directoryController.doctors);
router.get('/doctors/:id', idParamValidator, validate, directoryController.doctorById);

module.exports = router;