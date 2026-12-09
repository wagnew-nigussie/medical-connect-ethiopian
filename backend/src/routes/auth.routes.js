const express = require('express');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authRateLimiter } = require('../middleware/rateLimit');
const {
  registerValidator,
  loginValidator,
  refreshValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
  updateProfileValidator,
} = require('../validators/auth.validator');
const authController = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', authRateLimiter, registerValidator, validate, authController.register);
router.post('/login', authRateLimiter, loginValidator, validate, authController.login);
router.post('/refresh', authRateLimiter, refreshValidator, validate, authController.refresh);
router.post('/logout', authRateLimiter, authController.logout);
router.post(
  '/forgot-password',
  authRateLimiter,
  forgotPasswordValidator,
  validate,
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  resetPasswordValidator,
  validate,
  authController.resetPassword
);

router.use(authenticate);
router.get('/me', authController.me);
router.get('/profile', authController.profile);
router.patch('/profile', updateProfileValidator, validate, authController.updateProfile);
router.post(
  '/change-password',
  changePasswordValidator,
  validate,
  authController.changePassword
);

module.exports = router;
