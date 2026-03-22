const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateRegister } = require('../middleware/validate');
const {
  register,
  login,
  logout,
  getMe,
  googleAuth,
} = require('../controllers/authController');

const router = express.Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user with email, password, and profile info
 * @access  Public (rate-limited + validated)
 */
router.post('/register', authLimiter, validateRegister, register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user with email and password
 * @access  Public (rate-limited)
 */
router.post('/login', authLimiter, login);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Sign out the currently authenticated user
 * @access  Protected
 */
router.post('/logout', authenticate, logout);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get the current user's full profile
 * @access  Protected
 */
router.get('/me', authenticate, getMe);

/**
 * @route   POST /api/v1/auth/google
 * @desc    Initiate Google OAuth flow and return redirect URL
 * @access  Public (rate-limited)
 */
router.post('/google', authLimiter, googleAuth);

module.exports = { authRouter: router };
