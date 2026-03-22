const { supabaseAdmin } = require('../services/supabase');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * Returns the full profile of the currently authenticated user.
 * @param {import('express').Request} req - Express request (req.user from authenticate)
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getMe = async (req, res, next) => {
  try {
    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('id, full_name, email, avatar_url, role, skill_tags, college_name, rating_avg, rating_count, wallet_balance, is_verified, created_at')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      return sendError(res, 'User profile not found', 404);
    }

    return sendSuccess(res, { user });
  } catch (err) {
    console.error('[userController.getMe] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Updates the authenticated user's profile fields.
 * @param {import('express').Request} req - Request with body { full_name, avatar_url, skill_tags, college_name, role }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const updateMe = async (req, res, next) => {
  try {
    const { full_name, avatar_url, skill_tags, college_name, role } = req.body;
    const updates = {};

    if (full_name !== undefined) {
      if (typeof full_name !== 'string' || full_name.trim().length < 2) {
        return sendError(res, 'full_name must be at least 2 characters', 400);
      }
      updates.full_name = full_name.trim();
    }

    if (avatar_url !== undefined) {
      updates.avatar_url = avatar_url;
    }

    if (skill_tags !== undefined) {
      if (!Array.isArray(skill_tags) || skill_tags.length > 10) {
        return sendError(res, 'skill_tags must be an array with max 10 items', 400);
      }
      updates.skill_tags = skill_tags;
    }

    if (college_name !== undefined) {
      updates.college_name = college_name;
    }

    if (role !== undefined) {
      if (!['buyer', 'seller', 'both'].includes(role)) {
        return sendError(res, 'role must be buyer, seller, or both', 400);
      }
      updates.role = role;
    }

    if (Object.keys(updates).length === 0) {
      return sendError(res, 'No valid fields to update', 400);
    }

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, full_name, email, avatar_url, role, skill_tags, college_name, rating_avg, rating_count, wallet_balance, is_verified, created_at')
      .single();

    if (error) {
      return sendError(res, 'Failed to update profile', 500);
    }

    return sendSuccess(res, { user });
  } catch (err) {
    console.error('[userController.updateMe] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

/**
 * Returns the public profile of any user by ID.
 * Never exposes email or wallet_balance.
 * @param {import('express').Request} req - Request with params { userId }
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const getPublicProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('id, full_name, avatar_url, role, skill_tags, college_name, rating_avg, rating_count, is_verified')
      .eq('id', userId)
      .single();

    if (error || !user) {
      return sendError(res, 'User not found', 404);
    }

    return sendSuccess(res, { user });
  } catch (err) {
    console.error('[userController.getPublicProfile] Error:', { message: err.message, userId: req.params?.userId });
    next(err);
  }
};

/**
 * Uploads a base64-encoded avatar image to Supabase Storage and updates the user's avatar_url.
 * @param {import('express').Request} req - Request with body { image } (base64 string)
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next
 * @returns {Promise<void>}
 */
const uploadAvatar = async (req, res, next) => {
  try {
    const { image } = req.body;

    if (!image || typeof image !== 'string') {
      return sendError(res, 'Base64 image string is required', 400);
    }

    const matches = image.match(/^data:image\/(png|jpg|jpeg|webp);base64,(.+)$/);
    if (!matches) {
      return sendError(res, 'Invalid base64 image format. Expected data:image/<type>;base64,...', 400);
    }

    const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    const timestamp = Date.now();
    const filePath = `avatars/${req.user.id}/${timestamp}.${ext}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from('uploads')
      .upload(filePath, buffer, {
        contentType: `image/${matches[1]}`,
        upsert: true,
      });

    if (uploadError) {
      console.error('[userController.uploadAvatar] Upload error:', uploadError.message);
      return sendError(res, 'Failed to upload avatar', 500);
    }

    const { data: urlData } = supabaseAdmin.storage
      .from('uploads')
      .getPublicUrl(filePath);

    const avatarUrl = urlData.publicUrl;

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update({ avatar_url: avatarUrl })
      .eq('id', req.user.id);

    if (updateError) {
      return sendError(res, 'Failed to update avatar URL', 500);
    }

    return sendSuccess(res, { avatarUrl });
  } catch (err) {
    console.error('[userController.uploadAvatar] Error:', { message: err.message, userId: req.user?.id });
    next(err);
  }
};

module.exports = { getMe, updateMe, getPublicProfile, uploadAvatar };
