require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');

const { authRouter } = require('./src/routes/auth');
const { jobRouter } = require('./src/routes/jobs');
const { bidRouter } = require('./src/routes/bids');
const { userRouter } = require('./src/routes/users');
const { walletRouter } = require('./src/routes/wallet');
const { errorHandler } = require('./src/middleware/errorHandler');
const { generalLimiter } = require('./src/middleware/rateLimiter');
const { initJobSocket } = require('./src/sockets/jobSocket');
const { setIoInstance } = require('./src/queues/jobExpiryProcessor');

const app = express();
const server = http.createServer(app);

/**
 * Parse ALLOWED_ORIGINS from env (comma-separated) or fall back to wildcard.
 * @returns {string[]} Array of allowed origin strings
 */
const getAllowedOrigins = () => {
  const raw = process.env.ALLOWED_ORIGINS;
  if (!raw) return ['*'];
  return raw.split(',').map((o) => o.trim());
};

const allowedOrigins = getAllowedOrigins();

/**
 * Initialize Socket.io on the same HTTP server.
 * CORS configured to match ALLOWED_ORIGINS.
 */
const io = new Server(server, {
  cors: {
    origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
    methods: ['GET', 'POST'],
  },
});

// ─────────────────────────────────────────
// Global Middleware
// ─────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(generalLimiter);

// ─────────────────────────────────────────
// Health Check
// ─────────────────────────────────────────

/**
 * @route   GET /health
 * @desc    Legacy health check endpoint
 * @access  Public
 */
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok', timestamp: new Date().toISOString() },
    error: null,
  });
});

/**
 * @route   GET /api/v1/health
 * @desc    Versioned health check endpoint
 * @access  Public
 */
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok', timestamp: new Date().toISOString() },
    error: null,
  });
});

// ─────────────────────────────────────────
// API Routes — v1
// ─────────────────────────────────────────
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/jobs', jobRouter);
app.use('/api/v1/jobs/:jobId/bids', bidRouter);
app.use('/api/v1/bids', bidRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/wallet', walletRouter);

// ─────────────────────────────────────────
// Socket.io — Job Rooms & Real-time Events
// ─────────────────────────────────────────
initJobSocket(io);

// Make io accessible to route handlers via app
app.set('io', io);

// Give the BullMQ worker access to Socket.io for emitting events
setIoInstance(io);

// ─────────────────────────────────────────
// Global Error Handler (must be last middleware)
// ─────────────────────────────────────────
app.use(errorHandler);

// ─────────────────────────────────────────
// Start Server
// ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 GigFlash API running on port ${PORT}`);
  console.log(`📡 Socket.io ready for connections`);
  console.log(`⏰ BullMQ: ${process.env.REDIS_URL ? 'active' : 'disabled (no Redis)'}`);
  console.log(`🔒 CORS origins: ${allowedOrigins.join(', ')}`);
});

// ─────────────────────────────────────────
// Graceful Shutdown
// ─────────────────────────────────────────

/**
 * Handles graceful shutdown on SIGTERM/SIGINT.
 * Closes Socket.io, HTTP server, and logs exit.
 * @param {string} signal - The OS signal received
 */
const gracefulShutdown = (signal) => {
  console.log(`\n⛔  ${signal} received. Shutting down gracefully...`);

  io.close(() => {
    console.log('📡 Socket.io connections closed');
  });

  server.close(() => {
    console.log('🚀 HTTP server closed');
    process.exit(0);
  });

  // Force exit after 10 seconds
  setTimeout(() => {
    console.error('⚠️  Could not close connections in time, forcing shutdown');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

module.exports = { app, server, io };
