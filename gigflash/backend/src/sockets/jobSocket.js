const { supabaseAdmin } = require('../services/supabase');

/**
 * Initializes Socket.io event handlers for job-related real-time features.
 * Authenticates connections via Supabase JWT, joins users to appropriate rooms
 * (personal, skill-based, college), and handles subscribe/unsubscribe events.
 * @param {import('socket.io').Server} io - The Socket.io server instance
 * @returns {void}
 */
const initJobSocket = (io) => {
  // ─────────────────────────────────────────
  // Socket.io Authentication Middleware
  // ─────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const { data, error } = await supabaseAdmin.auth.getUser(token);

      if (error || !data?.user) {
        return next(new Error('Invalid or expired token'));
      }

      socket.user = data.user;
      next();
    } catch (err) {
      console.error('[Socket Auth] Error:', { error: err.message });
      next(new Error('Authentication failed'));
    }
  });

  // ─────────────────────────────────────────
  // Connection Handler
  // ─────────────────────────────────────────
  io.on('connection', async (socket) => {
    try {
      const userId = socket.user.id;
      console.log(`[Socket] User connected: ${userId} (${socket.id})`);

      // Join personal room
      socket.join(`user:${userId}`);

      // Join the global feed room
      socket.join('feed');

      // Fetch user profile for skill tags and college
      await joinUserRooms(socket, userId);

      // ── Client-initiated events ────────────
      socket.on('job:subscribe', (data) => {
        try {
          const { jobId } = data;
          if (jobId) {
            socket.join(`job:${jobId}`);
            console.log(`[Socket] ${userId} subscribed to job:${jobId}`);
          }
        } catch (err) {
          console.error('[Socket] job:subscribe error:', {
            userId,
            error: err.message,
          });
        }
      });

      socket.on('job:unsubscribe', (data) => {
        try {
          const { jobId } = data;
          if (jobId) {
            socket.leave(`job:${jobId}`);
            console.log(`[Socket] ${userId} unsubscribed from job:${jobId}`);
          }
        } catch (err) {
          console.error('[Socket] job:unsubscribe error:', {
            userId,
            error: err.message,
          });
        }
      });

      socket.on('disconnect', (reason) => {
        console.log(`[Socket] User disconnected: ${userId} — ${reason}`);
      });
    } catch (err) {
      console.error('[Socket] Connection handler error:', {
        error: err.message,
      });
    }
  });
};

/**
 * Fetches the user's profile and joins them to skill tag and college rooms.
 * @param {import('socket.io').Socket} socket - The connected socket
 * @param {string} userId - The user's UUID
 * @returns {Promise<void>}
 */
const joinUserRooms = async (socket, userId) => {
  try {
    const { data: profile } = await supabaseAdmin
      .from('users')
      .select('skill_tags, college_id')
      .eq('id', userId)
      .single();

    if (!profile) return;

    // Join skill tag rooms
    if (profile.skill_tags && profile.skill_tags.length > 0) {
      profile.skill_tags.forEach((tag) => {
        socket.join(`skill:${tag}`);
      });
    }

    // Join college room
    if (profile.college_id) {
      socket.join(`college:${profile.college_id}`);
    }
  } catch (err) {
    console.error('[Socket] joinUserRooms error:', {
      userId,
      error: err.message,
    });
  }
};

module.exports = { initJobSocket };
