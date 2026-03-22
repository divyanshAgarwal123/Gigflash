const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const {
  getMe,
  updateMe,
  getPublicProfile,
  uploadAvatar,
} = require('../controllers/userController');

const router = express.Router();

/**
 * @route   GET /api/v1/users/me
 * @desc    Get the authenticated user's full profile
 * @access  Protected
 */
router.get('/me', authenticate, getMe);

/**
 * @route   PATCH /api/v1/users/me
 * @desc    Update the authenticated user's profile
 * @access  Protected
 */
router.patch('/me', authenticate, updateMe);

/**
 * @route   POST /api/v1/users/me/avatar
 * @desc    Upload avatar image (base64) to Supabase Storage
 * @access  Protected
 */
router.post('/me/avatar', authenticate, uploadAvatar);

/**
 * @route   GET /api/v1/users/:userId
 * @desc    Get a user's public profile (safe fields only)
 * @access  Protected
 */
router.get('/:userId', authenticate, getPublicProfile);

module.exports = { userRouter: router };
