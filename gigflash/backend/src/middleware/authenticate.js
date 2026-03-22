const { supabaseAdmin } = require('../services/supabase');
const { sendError } = require('../utils/response');

/**
 * Express middleware that verifies the Supabase JWT from the
 * Authorization header and attaches the decoded user to req.user.
 * Returns 401 if the token is missing, malformed, or invalid.
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 * @returns {Promise<void>}
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Missing or malformed authorization token', 401);
    }

    const token = authHeader.split(' ')[1];

    const { data, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !data?.user) {
      return sendError(res, 'Invalid or expired token', 401);
    }

    req.user = data.user;
    req.accessToken = token;
    next();
  } catch (err) {
    console.error('[authenticate] Token verification failed:', {
      error: err.message,
    });
    return sendError(res, 'Authentication failed', 401);
  }
};

module.exports = { authenticate };
