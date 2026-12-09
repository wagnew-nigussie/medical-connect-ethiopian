const express = require('express');
const authenticate = require('../middleware/auth');
const authorizeRoles = require('../middleware/rbac');
const validate = require('../middleware/validate');
const {
  reviewIdParamValidator,
  createReviewValidator,
  updateReviewValidator,
  listReviewsValidator,
} = require('../validators/reviews.validator');
const reviewsController = require('../controllers/reviews.controller');

const router = express.Router();

router.get('/', listReviewsValidator, validate, reviewsController.list);
router.get('/:id', reviewIdParamValidator, validate, reviewsController.getById);

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('patient', 'admin'),
  createReviewValidator,
  validate,
  reviewsController.create
);
router.patch(
  '/:id',
  authorizeRoles('patient', 'admin'),
  updateReviewValidator,
  validate,
  reviewsController.update
);

module.exports = router;