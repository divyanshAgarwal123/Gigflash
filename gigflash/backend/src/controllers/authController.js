const { supabaseAdmin } = require('../services/supabase');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * Registers a new user via Supabase Auth and inserts a profile row into the users table.
 * @param {import('express').Request} req - Express request with body { email, password, full_name, role, skill_tags, college_name }
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 * @returns {Promise<void>}
 */
const register = async (req, res, next) => {
  try {
    const { email, password, fullName, role, skillTags, collegeName } = req.body;

    if (!email || !password || !fullName) {
      return sendError(res, 'Email, password, and full name are required', 400);
    }

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (authError) {
      return sendError(res, authError.message, 400);
    }

    const userId = authData.user.id;

    const { error: profileError } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId,
        full_name: fullName,
        email,
        role: role || 'both',
        skill_tags: skillTags || [],
        college_name: collegeName || null,
      });

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return sendError(res, 'Failed to create user profile', 500);
    }

    const { data: session } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });

    const { data: loginData, error: loginError } =
      await supabaseAdmin.auth.signInWithPassword({ email, password });

    if (loginError) {
      return sendSuccess(res, { user: authData.user, session: null }, 201);
    }

    return sendSuccess(
      res,
      {
        user: loginData.user,
        session: {
          accessToken: loginData.session.access_token,
          refreshToken: loginData.session.refresh_token,
        },
      },
      201
    );
  } catch (err) {
    console.error('[authController.register] Error:', {
      message: err.message,
      body: req.body,
    });
    next(err);
  }
};

/**
 * Authenticates a user with email and password.
 * @param {import('express').Request} req - Express request with body { email, password }
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 * @returns {Promise<void>}
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 'Email and password are required', 400);
    }

    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return sendError(res, 'Invalid email or password', 401);
    }

    return sendSuccess(res, {
      user: data.user,
      session: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      },
    });
  } catch (err) {
    console.error('[authController.login] Error:', {
      message: err.message,
      body: { email: req.body?.email },
    });
    next(err);
  }
};

/**
 * Signs out the currently authenticated user.
 * @param {import('express').Request} req - Express request (must have req.user from authenticate middleware)
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 * @returns {Promise<void>}
 */
const logout = async (req, res, next) => {
  try {
    const { error } = await supabaseAdmin.auth.admin.signOut(
      req.accessToken
    );

    if (error) {
      console.error('[authController.logout] Supabase signOut error:', {
        message: error.message,
      });
    }

    return sendSuccess(res, null);
  } catch (err) {
    console.error('[authController.logout] Error:', {
      message: err.message,
      userId: req.user?.id,
    });
    next(err);
  }
};

/**
 * Fetches the full profile of the currently authenticated user.
 * @param {import('express').Request} req - Express request (must have req.user from authenticate middleware)
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 * @returns {Promise<void>}
 */
const getMe = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error || !data) {
      return sendError(res, 'User profile not found', 404);
    }

    return sendSuccess(res, { user: data });
  } catch (err) {
    console.error('[authController.getMe] Error:', {
      message: err.message,
      userId: req.user?.id,
    });
    next(err);
  }
};

/**
 * Initiates Google OAuth flow via Supabase and returns the redirect URL.
 * The mobile app should open this URL in an in-app browser.
 * @param {import('express').Request} req - Express request with body { redirectUrl }
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 * @returns {Promise<void>}
 */
const googleAuth = async (req, res, next) => {
  try {
    const { redirectUrl } = req.body;

    const { data, error } = await supabaseAdmin.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl || process.env.GOOGLE_OAUTH_REDIRECT_URL,
      },
    });

    if (error) {
      return sendError(res, 'Failed to initiate Google sign-in', 500);
    }

    return sendSuccess(res, { url: data.url });
  } catch (err) {
    console.error('[authController.googleAuth] Error:', {
      message: err.message,
    });
    next(err);
  }
};

module.exports = { register, login, logout, getMe, googleAuth };
