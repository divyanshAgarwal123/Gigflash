const { Queue } = require('bullmq');
const IORedis = require('ioredis');

let connection = null;
let jobExpiryQueue = null;

/**
 * Attempts to create a Redis connection. If REDIS_URL is not set, BullMQ is disabled.
 * @returns {IORedis|null} Redis connection or null
 */
const initRedis = () => {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.log('⚠️  REDIS_URL not set — BullMQ job expiry queue disabled. Jobs will not auto-expire.');
    return null;
  }

  try {
    const conn = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    conn.on('error', (err) => {
      console.error('[Redis] Connection error:', err.message);
    });
    return conn;
  } catch (err) {
    console.error('[Redis] Failed to connect:', err.message);
    return null;
  }
};

connection = initRedis();

if (connection) {
  jobExpiryQueue = new Queue('job-expiry', { connection });
}

/**
 * Schedules a delayed BullMQ job to expire a gig after the remaining time.
 * No-op if Redis is not available.
 * @param {string} jobId - The UUID of the gig to expire
 * @param {number} delayMs - Milliseconds until the job should expire
 * @returns {Promise<import('bullmq').Job|null>} The created BullMQ job or null
 */
const scheduleJobExpiry = async (jobId, delayMs) => {
  if (!jobExpiryQueue) {
    console.log(`[JobExpiryQueue] Redis unavailable — skipping expiry schedule for job ${jobId}`);
    return null;
  }

  try {
    const bullJob = await jobExpiryQueue.add(
      `expire-job-${jobId}`,
      { jobId },
      {
        delay: Math.max(delayMs, 0),
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        jobId: `expiry-${jobId}`,
        removeOnComplete: true,
        removeOnFail: 50,
      }
    );
    console.log(`[JobExpiryQueue] Scheduled expiry for job ${jobId} in ${Math.round(delayMs / 1000)}s`);
    return bullJob;
  } catch (err) {
    console.error('[JobExpiryQueue] Failed to schedule expiry:', { jobId, error: err.message });
    return null;
  }
};

/**
 * Cancels a scheduled expiry job when a bid is accepted or job is cancelled.
 * No-op if Redis is not available.
 * @param {string} jobId - The UUID of the gig whose expiry to cancel
 * @returns {Promise<void>}
 */
const cancelJobExpiry = async (jobId) => {
  if (!jobExpiryQueue) return;

  try {
    const bullJob = await jobExpiryQueue.getJob(`expiry-${jobId}`);
    if (bullJob) {
      await bullJob.remove();
      console.log(`[JobExpiryQueue] Cancelled expiry for job ${jobId}`);
    }
  } catch (err) {
    console.error('[JobExpiryQueue] Failed to cancel expiry:', { jobId, error: err.message });
  }
};

module.exports = { jobExpiryQueue, scheduleJobExpiry, cancelJobExpiry, connection };
