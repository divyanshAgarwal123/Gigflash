const { Worker } = require('bullmq');
const { connection } = require('./jobExpiryQueue');
const { supabaseAdmin } = require('../services/supabase');

let ioInstance = null;

/**
 * Sets the Socket.io instance so the worker can emit events.
 * Must be called once from index.js after Socket.io is initialized.
 * @param {import('socket.io').Server} io - The Socket.io server instance
 */
const setIoInstance = (io) => {
  ioInstance = io;
};

/**
 * Initialize the BullMQ Worker only if Redis connection is available.
 * If Redis is not configured, skip worker creation entirely.
 */
let jobExpiryWorker = null;

if (connection) {
  jobExpiryWorker = new Worker(
    'job-expiry',
    async (bullJob) => {
      const { jobId } = bullJob.data;

      try {
        const { data: gigJob, error: fetchError } = await supabaseAdmin
          .from('jobs')
          .select('id, status')
          .eq('id', jobId)
          .single();

        if (fetchError) {
          console.error('[JobExpiryProcessor] Failed to fetch job:', { jobId, error: fetchError.message });
          throw new Error(fetchError.message);
        }

        if (!gigJob || gigJob.status !== 'open') {
          console.log(`[JobExpiryProcessor] Job ${jobId} is no longer open (status: ${gigJob?.status}). Skipping.`);
          return;
        }

        const { error: updateError } = await supabaseAdmin
          .from('jobs')
          .update({ status: 'expired' })
          .eq('id', jobId);

        if (updateError) {
          console.error('[JobExpiryProcessor] Failed to expire job:', { jobId, error: updateError.message });
          throw new Error(updateError.message);
        }

        if (ioInstance) {
          ioInstance.to(`job:${jobId}`).emit('job:expired', { jobId });
          ioInstance.to('feed').emit('job:removed', { jobId });
        }

        console.log(`[JobExpiryProcessor] ✅ Job ${jobId} expired successfully`);
      } catch (err) {
        console.error('[JobExpiryProcessor] Processing error:', { jobId, error: err.message });
        throw err;
      }
    },
    { connection, concurrency: 5 }
  );

  jobExpiryWorker.on('failed', (job, err) => {
    console.error(`[JobExpiryProcessor] Job ${job?.data?.jobId} failed:`, err.message);
  });

  jobExpiryWorker.on('completed', (job) => {
    console.log(`[JobExpiryProcessor] Job ${job?.data?.jobId} completed`);
  });

  console.log('⏰ BullMQ job expiry worker started');
} else {
  console.log('⚠️  BullMQ worker not started — Redis not available');
}

module.exports = { jobExpiryWorker, setIoInstance };
