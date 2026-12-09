const express = require('express');
const authenticate = require('../middleware/auth');
const authorizeRoles = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  appointmentIdParamValidator,
  slotsQueryValidator,
  createAppointmentValidator,
  reasonBodyValidator,
  rescheduleAppointmentValidator,
  listAppointmentsValidator,
} = require('../validators/appointments.validator');
const appointmentsController = require('../controllers/appointments.controller');

const router = express.Router();

router.get('/slots', slotsQueryValidator, validate, appointmentsController.slots);

router.use(authenticate);

router.get('/', listAppointmentsValidator, validate, appointmentsController.list);
router.post(
  '/',
  authorizeRoles('patient', 'admin'),
  createAppointmentValidator,
  validate,
  appointmentsController.create
);
router.get('/:id', appointmentIdParamValidator, validate, appointmentsController.getById);
router.patch(
  '/:id/confirm',
  authorizeRoles('doctor', 'admin'),
  appointmentIdParamValidator,
  validate,
  appointmentsController.confirm
);
router.patch(
  '/:id/reject',
  authorizeRoles('doctor', 'admin'),
  reasonBodyValidator,
  validate,
  appointmentsController.reject
);
router.patch(
  '/:id/cancel',
  reasonBodyValidator,
  validate,
  appointmentsController.cancel
);
router.patch(
  '/:id/complete',
  authorizeRoles('doctor', 'admin'),
  appointmentIdParamValidator,
  validate,
  appointmentsController.complete
);
router.patch(
  '/:id/no-show',
  authorizeRoles('doctor', 'admin'),
  appointmentIdParamValidator,
  validate,
  appointmentsController.noShow
);
router.post(
  '/:id/reschedule',
  rescheduleAppointmentValidator,
  validate,
  appointmentsController.reschedule
);

module.exports = router;