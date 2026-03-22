const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requireBuyerRole, requireJobPoster } = require('../middleware/authorize');
const { jobPostLimiter } = require('../middleware/rateLimiter');
const { validateJobPost } = require('../middleware/validate');
const {
  createJob,
  getJobs,
  getJobById,
  getMyJobs,
  getAssignedJobs,
  deliverJob,
  deleteJob,
} = require('../controllers/jobController');

const router = express.Router();

/**
 * @route   GET /api/v1/jobs/mine
 * @desc    List all jobs posted by the current user
 * @access  Protected
 */
router.get('/mine', authenticate, getMyJobs);

/**
 * @route   GET /api/v1/jobs/assigned
 * @desc    List all jobs the user is working on (accepted bids)
 * @access  Protected
 */
router.get('/assigned', authenticate, getAssignedJobs);

/**
 * @route   POST /api/v1/jobs
 * @desc    Create a new job posting
 * @access  Protected + buyer role + rate-limited + validated
 */
router.post('/', authenticate, requireBuyerRole, jobPostLimiter, validateJobPost, createJob);

/**
 * @route   GET /api/v1/jobs
 * @desc    List open, non-expired jobs with optional filters
 * @access  Protected
 */
router.get('/', authenticate, getJobs);

/**
 * @route   GET /api/v1/jobs/:jobId
 * @desc    Get a single job by ID (with bids if poster, myBid if worker)
 * @access  Protected
 */
router.get('/:jobId', authenticate, getJobById);

/**
 * @route   PATCH /api/v1/jobs/:jobId/deliver
 * @desc    Submit delivery for an in_progress job (accepted worker only)
 * @access  Protected
 */
router.patch('/:jobId/deliver', authenticate, deliverJob);

/**
 * @route   DELETE /api/v1/jobs/:jobId
 * @desc    Cancel an open job (poster only)
 * @access  Protected + requireJobPoster
 */
router.delete('/:jobId', authenticate, requireJobPoster, deleteJob);

module.exports = { jobRouter: router };
