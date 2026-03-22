const { supabaseAdmin } = require('../services/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { cancelJobExpiry } = require('../queues/jobExpiryQueue');

/**
 * Places a new bid on an open job.
 * Validates: no self-bidding, no duplicate bids, job must be open.
 * @param {import('express').Request} req - Request with params { jobId } and body { amount, delivery_minutes, message }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const createBid = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { amount, delivery_minutes, message } = req.body;

    const { data: job, error: jobError } = await supabaseAdmin
      .from('jobs')
      .select('id, poster_id, status')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return sendError(res, 'Job not found', 404);
    }
    if (job.status !== 'open') {
      return sendError(res, 'This job is no longer accepting bids', 400);
    }

    const { data: existing } = await supabaseAdmin
      .from('bids')
      .select('id')
      .eq('job_id', jobId)
      .eq('bidder_id', req.user.id)
      .neq('status', 'withdrawn')
      .maybeSingle();

    if (existing) {
      return sendError(res, 'You have already placed a bid on this job', 409);
    }

    const { data: bid, error: insertError } = await supabaseAdmin
      .from('bids')
      .insert({
        job_id: jobId,
        bidder_id: req.user.id,
        amount,
        delivery_minutes,
        message: message || null,
      })
      .select('*, bidder:users!bidder_id(id, full_name, avatar_url, rating_avg)')
      .single();

    if (insertError) {
      return sendError(res, 'Failed to place bid', 500);
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`job:${jobId}`).emit('bid:new', { bid });
    }

    return sendSuccess(res, { bid }, 201);
  } catch (err) {
    console.error('[bidController.createBid] Error:', { message: err.message, jobId: req.params?.jobId, userId: req.user?.id });
    next(err);
  }
};

/**
 * Fetches all bids for a job. Only accessible by the job poster (enforced by middleware).
 * @param {import('express').Request} req - Request with params { jobId }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getBidsForJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const { data: bids, error } = await supabaseAdmin
      .from('bids')
      .select('*, bidder:users!bidder_id(id, full_name, avatar_url, rating_avg)')
      .eq('job_id', jobId)
      .order('amount', { ascending: true });

    if (error) {
      return sendError(res, 'Failed to fetch bids', 500);
    }

    return sendSuccess(res, { bids });
  } catch (err) {
    console.error('[bidController.getBidsForJob] Error:', { message: err.message, jobId: req.params?.jobId });
    next(err);
  }
};

/**
 * Returns all bids placed by the authenticated user.
 * Includes job details for each bid. Filterable by status.
 * @param {import('express').Request} req - Request with query { status }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getMyBids = async (req, res, next) => {
  try {
    const statusFilter = req.query.status;

    let query = supabaseAdmin
      .from('bids')
      .select('*, job:jobs!job_id(id, title, description, skill_tags, budget_min, budget_max, status, expires_at, poster:users!poster_id(id, full_name, avatar_url))')
      .eq('bidder_id', req.user.id)
      .order('created_at', { ascending: false });

    if (statusFilter && ['pending', 'accepted', 'rejected', 'withdrawn'].includes(statusFilter)) {
      query = query.eq('status', statusFilter);
    }

    const { data: bids, error } = await query;

    if (error) {
      return sendError(res, 'Failed to fetch your bids', 500);
    }

    return sendSuccess(res, { bids: bids || [] });
  } catch (err) {
    console.error('[bidController.getMyBids] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Accepts a bid on a job. Poster only (enforced by middleware).
 * Rejects all other bids, moves job to 'in_progress', cancels BullMQ expiry.
 * @param {import('express').Request} req - Request with params { jobId, bidId }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const acceptBid = async (req, res, next) => {
  try {
    const { jobId, bidId } = req.params;

    // req.job may be set by requireJobPoster middleware
    const job = req.job || (await (async () => {
      const { data } = await supabaseAdmin.from('jobs').select('id, poster_id, status').eq('id', jobId).single();
      return data;
    })());

    if (!job) {
      return sendError(res, 'Job not found', 404);
    }
    if (job.status !== 'open') {
      return sendError(res, 'This job is no longer accepting bids', 400);
    }

    const { data: acceptedBid, error: acceptError } = await supabaseAdmin
      .from('bids')
      .update({ status: 'accepted' })
      .eq('id', bidId)
      .eq('job_id', jobId)
      .select('*')
      .single();

    if (acceptError || !acceptedBid) {
      return sendError(res, 'Bid not found', 404);
    }

    // Reject all other pending bids
    await supabaseAdmin
      .from('bids')
      .update({ status: 'rejected' })
      .eq('job_id', jobId)
      .neq('id', bidId)
      .eq('status', 'pending');

    const { data: updatedJob } = await supabaseAdmin
      .from('jobs')
      .update({ status: 'in_progress', accepted_bid_id: bidId })
      .eq('id', jobId)
      .select('*')
      .single();

    await cancelJobExpiry(jobId);

    const io = req.app.get('io');
    if (io) {
      io.to(`job:${jobId}`).emit('bid:accepted', { bid: acceptedBid, jobId });
      io.to(`job:${jobId}`).emit('bid:rejected', { jobId, acceptedBidId: bidId });
      io.to('feed').emit('job:removed', { jobId });
    }

    return sendSuccess(res, { job: updatedJob, acceptedBid });
  } catch (err) {
    console.error('[bidController.acceptBid] Error:', { message: err.message, jobId: req.params?.jobId, bidId: req.params?.bidId });
    next(err);
  }
};

/**
 * Withdraws a pending bid. Bidder only (enforced by middleware).
 * @param {import('express').Request} req - Request with params { jobId, bidId }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const withdrawBid = async (req, res, next) => {
  try {
    const { jobId, bidId } = req.params;

    // req.bid may be set by requireBidOwner middleware
    const bid = req.bid || (await (async () => {
      const { data } = await supabaseAdmin.from('bids').select('id, bidder_id, status').eq('id', bidId).eq('job_id', jobId).single();
      return data;
    })());

    if (!bid) {
      return sendError(res, 'Bid not found', 404);
    }
    if (bid.status !== 'pending') {
      return sendError(res, 'Only pending bids can be withdrawn', 400);
    }

    const { error: updateError } = await supabaseAdmin
      .from('bids')
      .update({ status: 'withdrawn' })
      .eq('id', bidId);

    if (updateError) {
      return sendError(res, 'Failed to withdraw bid', 500);
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`job:${jobId}`).emit('bid:withdrawn', { bidId, jobId });
    }

    return sendSuccess(res, null);
  } catch (err) {
    console.error('[bidController.withdrawBid] Error:', { message: err.message, jobId: req.params?.jobId, bidId: req.params?.bidId });
    next(err);
  }
};

module.exports = { createBid, getBidsForJob, getMyBids, acceptBid, withdrawBid };
