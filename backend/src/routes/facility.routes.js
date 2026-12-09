const express = require('express');
const validate = require('../middleware/validate');
const { registerFacilityValidator } = require('../validators/facility.validator');
const facilityController = require('../controllers/facility.controller');

const router = express.Router();

// Public self-registration for a facility and its first administrator (SRS EP-38).
router.post('/facilities', registerFacilityValidator, validate, facilityController.register);

module.exports = router;
