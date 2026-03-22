/**
 * Valid skill tags (mirrored from shared/constants).
 */
const VALID_SKILL_TAGS = [
  'presentation', 'logo-design', 'excel', 'coding', 'video-editing',
  'essay-writing', 'data-entry', 'web-design', 'graphic-design',
  'resume-writing', 'translation', 'social-media', 'photo-editing',
  'copywriting', 'ui-ux-design', 'research', 'proofreading',
  'animation', 'audio-editing', 'spreadsheet-automation',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Returns a 400 validation error response.
 * @param {Object} res - Express response
 * @param {string} field - Field name
 * @param {string} message - Error message
 * @returns {Object} JSON response
 */
const validationError = (res, field, message) => {
  return res.status(400).json({
    success: false,
    data: null,
    error: `${field}: ${message}`,
  });
};

/**
 * Validates POST /api/v1/jobs body.
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 */
const validateJobPost = (req, res, next) => {
  const { title, description, skill_tags, budget_min, budget_max, college_only, college_id } = req.body;

  if (!title || typeof title !== 'string') return validationError(res, 'title', 'required string');
  if (title.trim().length < 10) return validationError(res, 'title', 'must be at least 10 characters');
  if (title.trim().length > 100) return validationError(res, 'title', 'cannot exceed 100 characters');

  if (!description || typeof description !== 'string') return validationError(res, 'description', 'required string');
  if (description.trim().length < 20) return validationError(res, 'description', 'must be at least 20 characters');
  if (description.trim().length > 1000) return validationError(res, 'description', 'cannot exceed 1000 characters');

  if (!Array.isArray(skill_tags) || skill_tags.length < 1) return validationError(res, 'skill_tags', 'must include at least 1 tag');
  if (skill_tags.length > 5) return validationError(res, 'skill_tags', 'maximum 5 tags');
  for (const tag of skill_tags) {
    if (!VALID_SKILL_TAGS.includes(tag)) return validationError(res, 'skill_tags', `invalid tag: ${tag}`);
  }

  if (budget_min == null || typeof budget_min !== 'number') return validationError(res, 'budget_min', 'required number');
  if (budget_min < 50) return validationError(res, 'budget_min', 'minimum is ₹50');

  if (budget_max == null || typeof budget_max !== 'number') return validationError(res, 'budget_max', 'required number');
  if (budget_max < budget_min) return validationError(res, 'budget_max', 'must be >= budget_min');
  if (budget_max > 10000) return validationError(res, 'budget_max', 'maximum is ₹10,000');

  if (college_only !== undefined && typeof college_only !== 'boolean') {
    return validationError(res, 'college_only', 'must be boolean');
  }
  if (college_only === true && !college_id) {
    return validationError(res, 'college_id', 'required when college_only is true');
  }

  next();
};

/**
 * Validates POST /api/v1/jobs/:jobId/bids body.
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 */
const validateBidPost = (req, res, next) => {
  const { amount, delivery_minutes, message } = req.body;

  if (amount == null || typeof amount !== 'number') return validationError(res, 'amount', 'required number');
  if (amount < 50) return validationError(res, 'amount', 'minimum bid is ₹50');
  if (amount > 10000) return validationError(res, 'amount', 'maximum bid is ₹10,000');

  if (delivery_minutes == null || typeof delivery_minutes !== 'number') return validationError(res, 'delivery_minutes', 'required integer');
  if (!Number.isInteger(delivery_minutes)) return validationError(res, 'delivery_minutes', 'must be an integer');
  if (delivery_minutes < 15) return validationError(res, 'delivery_minutes', 'minimum is 15 minutes');
  if (delivery_minutes > 120) return validationError(res, 'delivery_minutes', 'maximum is 120 minutes');

  if (message !== undefined && message !== null) {
    if (typeof message !== 'string') return validationError(res, 'message', 'must be a string');
    if (message.length > 300) return validationError(res, 'message', 'maximum 300 characters');
  }

  next();
};

/**
 * Validates POST /api/v1/auth/register body.
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 */
const validateRegister = (req, res, next) => {
  const { full_name, email, password, role, skill_tags } = req.body;

  if (!full_name || typeof full_name !== 'string') return validationError(res, 'full_name', 'required string');
  if (full_name.trim().length < 2) return validationError(res, 'full_name', 'must be at least 2 characters');
  if (full_name.trim().length > 50) return validationError(res, 'full_name', 'cannot exceed 50 characters');

  if (!email || typeof email !== 'string') return validationError(res, 'email', 'required string');
  if (!EMAIL_RE.test(email.trim())) return validationError(res, 'email', 'invalid email format');

  if (!password || typeof password !== 'string') return validationError(res, 'password', 'required string');
  if (password.length < 8) return validationError(res, 'password', 'must be at least 8 characters');
  if (!/[A-Z]/.test(password)) return validationError(res, 'password', 'must contain at least 1 uppercase letter');
  if (!/[0-9]/.test(password)) return validationError(res, 'password', 'must contain at least 1 number');
  if (!/[^a-zA-Z0-9]/.test(password)) return validationError(res, 'password', 'must contain at least 1 special character');

  if (!role || !['buyer', 'seller', 'both'].includes(role)) {
    return validationError(res, 'role', 'must be one of: buyer, seller, both');
  }

  if (role === 'seller' || role === 'both') {
    if (!Array.isArray(skill_tags) || skill_tags.length < 1) {
      return validationError(res, 'skill_tags', 'required when role includes seller (min 1 tag)');
    }
    if (skill_tags.length > 10) return validationError(res, 'skill_tags', 'maximum 10 tags');
    for (const tag of skill_tags) {
      if (!VALID_SKILL_TAGS.includes(tag)) return validationError(res, 'skill_tags', `invalid tag: ${tag}`);
    }
  }

  next();
};

module.exports = { validateJobPost, validateBidPost, validateRegister };
