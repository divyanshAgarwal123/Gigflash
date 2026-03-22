/**
 * User role enum values matching the database CHECK constraint.
 */
export const USER_ROLES = {
  BUYER: 'buyer',
  SELLER: 'seller',
  BOTH: 'both',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

/**
 * Common digital skill tags available for selection during signup.
 * Workers with matching tags receive notifications for relevant jobs.
 */
export const SKILL_TAGS: string[] = [
  'presentation',
  'logo-design',
  'excel',
  'coding',
  'video-editing',
  'essay-writing',
  'data-entry',
  'web-design',
  'graphic-design',
  'resume-writing',
  'translation',
  'social-media',
  'photo-editing',
  'copywriting',
  'ui-ux-design',
  'research',
  'proofreading',
  'animation',
  'audio-editing',
  'spreadsheet-automation',
];

/**
 * Current API version prefix used in route mounting.
 */
export const API_VERSION = 'v1';

/**
 * Number of minutes before an unaccepted job auto-expires.
 */
export const JOB_EXPIRY_MINUTES = 90;

/**
 * Maximum delivery time a bidder can promise (in minutes).
 */
export const BID_MAX_DELIVERY_MINUTES = 120;

/**
 * Maximum number of bids allowed per job (optional cap).
 */
export const MAX_BIDS_PER_JOB = 20;
