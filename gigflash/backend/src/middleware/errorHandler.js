/**
 * Global Express error handling middleware.
 * Catches all unhandled errors, logs them internally,
 * and returns a sanitized JSON response to the client.
 * @param {Error} err - The error object
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} _next - Express next function (unused but required)
 * @returns {void}
 */
const errorHandler = (err, req, res, _next) => {
  console.error(`[ErrorHandler] ${req.method} ${req.originalUrl}:`, {
    message: err.message,
    stack: err.stack,
    timestamp: new Date().toISOString(),
  });

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500
    ? 'An unexpected error occurred. Please try again later.'
    : err.message;

  return res.status(statusCode).json({
    success: false,
    data: null,
    error: message,
  });
};

module.exports = { errorHandler };
