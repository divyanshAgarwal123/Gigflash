const rateLimit = require('express-rate-limit');

/**
 * Strict rate limiter for authentication routes.
 * Allows 10 requests per 15 minutes per IP.
 * Prevents brute-force login/register attempts.
 * @returns {Function} Express rate limiting middleware
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

/**
 * Bid submission rate limiter.
 * Allows 5 bids per 1 minute per user/IP.
 * Prevents bid spam.
 * @returns {Function} Express rate limiting middleware
 */
const bidLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many bids submitted. Please wait a minute before trying again.',
  },
});

/**
 * Job posting rate limiter.
 * Allows 3 job posts per 10 minutes per user/IP.
 * Prevents flood-posting.
 * @returns {Function} Express rate limiting middleware
 */
const jobPostLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many jobs posted. Please wait before posting another.',
  },
});

/**
 * General rate limiter for all other API routes.
 * Allows 100 requests per 1 minute per IP.
 * @returns {Function} Express rate limiting middleware
 */
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: 'Too many requests. Please slow down.',
  },
});

module.exports = { authLimiter, bidLimiter, jobPostLimiter, generalLimiter };
