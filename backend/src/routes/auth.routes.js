const express = require('express');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authRateLimiter } = require('../middleware/rateLimit');
const {
  registerValidator,
  loginValidator,
  refreshValidator,
} = require('../validators/auth.validator');
const authController = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', authRateLimiter, registerValidator, validate, authController.register);
router.post('/login', authRateLimiter, loginValidator, validate, authController.login);
router.post('/refresh', authRateLimiter, refreshValidator, validate, authController.refresh);
router.post('/logout', authRateLimiter, authController.logout);
router.get('/me', authenticate, authController.me);

module.exports = router;