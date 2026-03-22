const { supabaseAdmin } = require('../services/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { scheduleJobExpiry, cancelJobExpiry } = require('../queues/jobExpiryQueue');

const JOB_EXPIRY_MINUTES = 90;

/**
 * Creates a new job posting and schedules its auto-expiry.
 * @param {import('express').Request} req - Request with body { title, description, skill_tags, budget_min, budget_max, college_only, college_id }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const createJob = async (req, res, next) => {
  try {
    const { title, description, skill_tags, budget_min, budget_max, college_only, college_id } = req.body;

    const expiresAt = new Date(Date.now() + JOB_EXPIRY_MINUTES * 60 * 1000);

    const { data: job, error } = await supabaseAdmin
      .from('jobs')
      .insert({
        poster_id: req.user.id,
        title: title.trim(),
        description: description.trim(),
        skill_tags,
        budget_min,
        budget_max,
        college_only: college_only || false,
        college_id: college_id || null,
        expires_at: expiresAt.toISOString(),
      })
      .select('*, poster:users!poster_id(id, full_name, avatar_url, rating_avg)')
      .single();

    if (error) {
      return sendError(res, 'Failed to create job', 500);
    }

    const delayMs = expiresAt.getTime() - Date.now();
    await scheduleJobExpiry(job.id, delayMs);

    emitJobToSkillRooms(req, job);

    return sendSuccess(res, { job }, 201);
  } catch (err) {
    console.error('[jobController.createJob] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Emits a 'job:new' event to each skill tag room and the feed room.
 * @param {import('express').Request} req - Express request with io on app
 * @param {object} job - The newly created job
 */
const emitJobToSkillRooms = (req, job) => {
  const io = req.app.get('io');
  if (!io || !job.skill_tags) return;

  job.skill_tags.forEach((tag) => {
    io.to(`skill:${tag}`).emit('job:new', { job });
  });
  io.to('feed').emit('job:new', { job });
};

/**
 * Fetches a paginated list of open, non-expired jobs with optional filters.
 * @param {import('express').Request} req - Request with query { skill_tags, college_id, page, limit }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getJobs = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
    const offset = (page - 1) * limit;
    const { skill_tags: skillTagsParam, college_id: collegeId } = req.query;

    let query = supabaseAdmin
      .from('jobs')
      .select('*, poster:users!poster_id(id, full_name, avatar_url, rating_avg)', { count: 'exact' })
      .eq('status', 'open')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (skillTagsParam) {
      const tags = skillTagsParam.split(',').map((t) => t.trim());
      query = query.overlaps('skill_tags', tags);
    }

    if (collegeId) {
      query = query.eq('college_id', collegeId);
    }

    const { data: jobs, error, count } = await query;

    if (error) {
      return sendError(res, 'Failed to fetch jobs', 500);
    }

    return sendSuccess(res, { jobs, total: count, page });
  } catch (err) {
    console.error('[jobController.getJobs] Error:', { message: err.message, query: req.query });
    next(err);
  }
};

/**
 * Fetches a single job by ID. If the viewer is the poster, includes all bids.
 * If the viewer is a bidder, includes their own bid.
 * @param {import('express').Request} req - Request with params { jobId }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getJobById = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const { data: job, error } = await supabaseAdmin
      .from('jobs')
      .select('*, poster:users!poster_id(id, full_name, avatar_url, rating_avg)')
      .eq('id', jobId)
      .single();

    if (error || !job) {
      return sendError(res, 'Job not found', 404);
    }

    let bids = null;
    let myBid = null;

    if (job.poster_id === req.user.id) {
      // Poster sees all bids
      const { data: bidData } = await supabaseAdmin
        .from('bids')
        .select('*, bidder:users!bidder_id(id, full_name, avatar_url, rating_avg)')
        .eq('job_id', jobId)
        .order('amount', { ascending: true });
      bids = bidData;
    } else {
      // Worker sees only their own bid
      const { data: bidData } = await supabaseAdmin
        .from('bids')
        .select('*')
        .eq('job_id', jobId)
        .eq('bidder_id', req.user.id)
        .neq('status', 'withdrawn')
        .maybeSingle();
      myBid = bidData;
    }

    return sendSuccess(res, { job, bids, myBid });
  } catch (err) {
    console.error('[jobController.getJobById] Error:', { message: err.message, jobId: req.params?.jobId });
    next(err);
  }
};

/**
 * Returns all jobs posted by the authenticated user.
 * Includes bid count per job. Filterable by status query param.
 * @param {import('express').Request} req - Request with query { status }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getMyJobs = async (req, res, next) => {
  try {
    const statusFilter = req.query.status;

    let query = supabaseAdmin
      .from('jobs')
      .select('*, bids(count)')
      .eq('poster_id', req.user.id)
      .order('created_at', { ascending: false });

    if (statusFilter && ['open', 'in_progress', 'delivered', 'completed', 'expired', 'cancelled'].includes(statusFilter)) {
      query = query.eq('status', statusFilter);
    }

    const { data: jobs, error } = await query;

    if (error) {
      return sendError(res, 'Failed to fetch your jobs', 500);
    }

    // Flatten bid count from Supabase count syntax
    const formatted = (jobs || []).map((j) => ({
      ...j,
      bid_count: j.bids?.[0]?.count || 0,
      bids: undefined,
    }));

    return sendSuccess(res, { jobs: formatted });
  } catch (err) {
    console.error('[jobController.getMyJobs] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Returns all jobs where the accepted bid belongs to the authenticated user.
 * These are jobs the user is currently working on or has delivered/completed.
 * @param {import('express').Request} req - Request with query { status }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getAssignedJobs = async (req, res, next) => {
  try {
    // First get accepted bids for this user
    const { data: acceptedBids, error: bidErr } = await supabaseAdmin
      .from('bids')
      .select('job_id')
      .eq('bidder_id', req.user.id)
      .eq('status', 'accepted');

    if (bidErr) {
      return sendError(res, 'Failed to fetch assigned jobs', 500);
    }

    if (!acceptedBids || acceptedBids.length === 0) {
      return sendSuccess(res, { jobs: [] });
    }

    const jobIds = acceptedBids.map((b) => b.job_id);

    let query = supabaseAdmin
      .from('jobs')
      .select('*, poster:users!poster_id(id, full_name, avatar_url, rating_avg)')
      .in('id', jobIds)
      .order('created_at', { ascending: false });

    const statusFilter = req.query.status;
    if (statusFilter && ['in_progress', 'delivered', 'completed'].includes(statusFilter)) {
      query = query.eq('status', statusFilter);
    }

    const { data: jobs, error } = await query;

    if (error) {
      return sendError(res, 'Failed to fetch assigned jobs', 500);
    }

    return sendSuccess(res, { jobs: jobs || [] });
  } catch (err) {
    console.error('[jobController.getAssignedJobs] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Marks a job as delivered by the accepted worker.
 * @param {import('express').Request} req - Request with params { jobId } and body { delivery_note, file_urls }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const deliverJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { delivery_note, file_urls } = req.body;

    if (!delivery_note || typeof delivery_note !== 'string' || delivery_note.trim().length < 20) {
      return sendError(res, 'Delivery note must be at least 20 characters', 400);
    }

    // Verify user is the accepted worker
    const { data: job, error: jobErr } = await supabaseAdmin
      .from('jobs')
      .select('id, status, accepted_bid_id')
      .eq('id', jobId)
      .single();

    if (jobErr || !job) {
      return sendError(res, 'Job not found', 404);
    }

    if (job.status !== 'in_progress') {
      return sendError(res, 'Job must be in_progress to deliver', 400);
    }

    // Check accepted bid belongs to this user
    const { data: acceptedBid } = await supabaseAdmin
      .from('bids')
      .select('bidder_id')
      .eq('id', job.accepted_bid_id)
      .single();

    if (!acceptedBid || acceptedBid.bidder_id !== req.user.id) {
      return sendError(res, 'Only the accepted worker can deliver this job', 403);
    }

    const { data: updatedJob, error: updateErr } = await supabaseAdmin
      .from('jobs')
      .update({
        status: 'delivered',
        delivery_note: delivery_note.trim(),
        delivery_files: file_urls || [],
      })
      .eq('id', jobId)
      .select('*')
      .single();

    if (updateErr) {
      return sendError(res, 'Failed to submit delivery', 500);
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`job:${jobId}`).emit('job:delivered', { job: updatedJob });
    }

    return sendSuccess(res, { job: updatedJob });
  } catch (err) {
    console.error('[jobController.deliverJob] Error:', { message: err.message, jobId: req.params?.jobId });
    next(err);
  }
};

/**
 * Cancels an open job. Only the poster can cancel their own job.
 * @param {import('express').Request} req - Request with params { jobId }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const deleteJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    // req.job may already be set by requireJobPoster middleware
    const job = req.job || (await (async () => {
      const { data, error } = await supabaseAdmin
        .from('jobs')
        .select('id, poster_id, status')
        .eq('id', jobId)
        .single();
      if (error || !data) return null;
      return data;
    })());

    if (!job) {
      return sendError(res, 'Job not found', 404);
    }
    if (job.status !== 'open') {
      return sendError(res, 'Only open jobs can be cancelled', 400);
    }

    const { error: updateError } = await supabaseAdmin
      .from('jobs')
      .update({ status: 'cancelled' })
      .eq('id', jobId);

    if (updateError) {
      return sendError(res, 'Failed to cancel job', 500);
    }

    await cancelJobExpiry(jobId);

    const io = req.app.get('io');
    if (io) {
      io.to('feed').emit('job:removed', { jobId });
      io.to(`job:${jobId}`).emit('job:removed', { jobId });
    }

    return sendSuccess(res, null);
  } catch (err) {
    console.error('[jobController.deleteJob] Error:', { message: err.message, jobId: req.params?.jobId });
    next(err);
  }
};

module.exports = { createJob, getJobs, getJobById, getMyJobs, getAssignedJobs, deliverJob, deleteJob };
