const { supabase } = require('../services/supabase');

/**
 * Checks if the requester is the job poster.
 * @param {Object} req - Express request with req.user
 * @param {Object} job - Job row from DB
 * @returns {boolean}
 */
const isJobPoster = (req, job) => req.user.id === job.poster_id;

/**
 * Checks if the requester is the accepted worker on a job.
 * @param {Object} req - Express request with req.user
 * @param {Object} job - Job row from DB
 * @param {Object} acceptedBid - The accepted bid row
 * @returns {boolean}
 */
const isJobWorker = (req, job, acceptedBid) => {
  if (!acceptedBid) return false;
  return req.user.id === acceptedBid.bidder_id;
};

/**
 * Checks if the requester owns a bid.
 * @param {Object} req - Express request with req.user
 * @param {Object} bid - Bid row from DB
 * @returns {boolean}
 */
const isBidOwner = (req, bid) => req.user.id === bid.bidder_id;

/**
 * Checks if the requester has admin role. Reserved for future use.
 * @param {Object} req - Express request with req.user
 * @returns {boolean}
 */
const isAdmin = (req) => req.user.role === 'admin';

/**
 * Middleware factory: requires the requester to be the job poster.
 * Fetches job from DB and attaches to req.job.
 * @returns {Function} Express middleware
 */
const requireJobPoster = async (req, res, next) => {
  try {
    const jobId = req.params.jobId;
    const { data: job, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single();

    if (error || !job) {
      return res.status(404).json({ success: false, data: null, error: 'Job not found' });
    }

    if (!isJobPoster(req, job)) {
      return res.status(403).json({ success: false, data: null, error: 'Only the job poster can perform this action' });
    }

    req.job = job;
    next();
  } catch (err) {
    console.error('[requireJobPoster] error:', err);
    return res.status(500).json({ success: false, data: null, error: 'Authorization check failed' });
  }
};

/**
 * Middleware factory: requires the requester to be the accepted worker.
 * Fetches job + accepted bid and attaches to req.job / req.acceptedBid.
 * @returns {Function} Express middleware
 */
const requireJobWorker = async (req, res, next) => {
  try {
    const jobId = req.params.jobId;
    const { data: job, error: jobErr } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single();

    if (jobErr || !job) {
      return res.status(404).json({ success: false, data: null, error: 'Job not found' });
    }

    const { data: acceptedBid, error: bidErr } = await supabase
      .from('bids')
      .select('*')
      .eq('job_id', jobId)
      .eq('status', 'accepted')
      .single();

    if (bidErr || !isJobWorker(req, job, acceptedBid)) {
      return res.status(403).json({ success: false, data: null, error: 'Only the accepted worker can perform this action' });
    }

    req.job = job;
    req.acceptedBid = acceptedBid;
    next();
  } catch (err) {
    console.error('[requireJobWorker] error:', err);
    return res.status(500).json({ success: false, data: null, error: 'Authorization check failed' });
  }
};

/**
 * Middleware factory: requires the requester to own the bid.
 * Fetches bid from DB and attaches to req.bid.
 * @returns {Function} Express middleware
 */
const requireBidOwner = async (req, res, next) => {
  try {
    const bidId = req.params.bidId;
    const { data: bid, error } = await supabase
      .from('bids')
      .select('*')
      .eq('id', bidId)
      .single();

    if (error || !bid) {
      return res.status(404).json({ success: false, data: null, error: 'Bid not found' });
    }

    if (!isBidOwner(req, bid)) {
      return res.status(403).json({ success: false, data: null, error: 'Only the bid owner can perform this action' });
    }

    req.bid = bid;
    next();
  } catch (err) {
    console.error('[requireBidOwner] error:', err);
    return res.status(500).json({ success: false, data: null, error: 'Authorization check failed' });
  }
};

/**
 * Middleware factory: requires the user's role to include buyer permissions.
 * @returns {Function} Express middleware
 */
const requireBuyerRole = (req, res, next) => {
  const role = req.user?.role;
  if (role !== 'buyer' && role !== 'both') {
    return res.status(403).json({ success: false, data: null, error: 'Only buyers can perform this action' });
  }
  next();
};

/**
 * Middleware factory: requires the user NOT to be the job poster (for bidding).
 * Fetches job from DB if not already attached.
 * @returns {Function} Express middleware
 */
const requireNotPoster = async (req, res, next) => {
  try {
    const jobId = req.params.jobId;
    if (!req.job) {
      const { data: job, error } = await supabase
        .from('jobs')
        .select('poster_id')
        .eq('id', jobId)
        .single();

      if (error || !job) {
        return res.status(404).json({ success: false, data: null, error: 'Job not found' });
      }
      req.job = job;
    }

    if (req.user.id === req.job.poster_id) {
      return res.status(403).json({ success: false, data: null, error: 'You cannot bid on your own job' });
    }

    next();
  } catch (err) {
    console.error('[requireNotPoster] error:', err);
    return res.status(500).json({ success: false, data: null, error: 'Authorization check failed' });
  }
};

module.exports = {
  isJobPoster,
  isJobWorker,
  isBidOwner,
  isAdmin,
  requireJobPoster,
  requireJobWorker,
  requireBidOwner,
  requireBuyerRole,
  requireNotPoster,
};
