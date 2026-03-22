const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requireJobPoster, requireBidOwner, requireNotPoster } = require('../middleware/authorize');
const { bidLimiter } = require('../middleware/rateLimiter');
const { validateBidPost } = require('../middleware/validate');
const {
  createBid,
  getBidsForJob,
  getMyBids,
  acceptBid,
  withdrawBid,
} = require('../controllers/bidController');

const router = express.Router({ mergeParams: true });

/**
 * @route   GET /api/v1/bids/mine
 * @desc    List all bids placed by the current user (with job details)
 * @access  Protected
 */
router.get('/mine', authenticate, getMyBids);

/**
 * @route   POST /api/v1/jobs/:jobId/bids
 * @desc    Place a bid on an open job (cannot be poster)
 * @access  Protected + requireNotPoster + rate-limited + validated
 */
router.post('/', authenticate, requireNotPoster, bidLimiter, validateBidPost, createBid);

/**
 * @route   GET /api/v1/jobs/:jobId/bids
 * @desc    List all bids for a job (poster only)
 * @access  Protected + requireJobPoster
 */
router.get('/', authenticate, requireJobPoster, getBidsForJob);

/**
 * @route   PATCH /api/v1/jobs/:jobId/bids/:bidId/accept
 * @desc    Accept a bid (poster only)
 * @access  Protected + requireJobPoster
 */
router.patch('/:bidId/accept', authenticate, requireJobPoster, acceptBid);

/**
 * @route   PATCH /api/v1/jobs/:jobId/bids/:bidId/withdraw
 * @desc    Withdraw a pending bid (bidder only)
 * @access  Protected + requireBidOwner
 */
router.patch('/:bidId/withdraw', authenticate, requireBidOwner, withdrawBid);

module.exports = { bidRouter: router };
