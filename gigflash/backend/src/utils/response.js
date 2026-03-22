/**
 * Sends a standardized success response.
 * @param {import('express').Response} res - Express response object
 * @param {any} data - Response payload
 * @param {number} [statusCode=200] - HTTP status code
 * @returns {void}
 */
const sendSuccess = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    error: null,
  });
};

/**
 * Sends a standardized error response.
 * @param {import('express').Response} res - Express response object
 * @param {string} message - User-friendly error message
 * @param {number} [statusCode=500] - HTTP status code
 * @returns {void}
 */
const sendError = (res, message, statusCode = 500) => {
  return res.status(statusCode).json({
    success: false,
    data: null,
    error: message,
  });
};

module.exports = { sendSuccess, sendError };
