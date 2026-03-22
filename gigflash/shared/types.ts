/**
 * Represents a user profile in the GigFlash system.
 */
export interface User {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  role: 'buyer' | 'seller' | 'both';
  skillTags: string[];
  collegeName: string | null;
  collegeId: string | null;
  ratingAvg: number;
  ratingCount: number;
  walletBalance: number;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Represents a college entity.
 */
export interface College {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
  createdAt: string;
}

/**
 * Standard API response shape used across all endpoints.
 * @template T - The type of the data payload
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

/**
 * Represents an authenticated user session returned after login/register.
 */
export interface AuthSession {
  user: User;
  accessToken: string;
  refreshToken: string;
}

/**
 * Represents a job/gig posting in the marketplace.
 */
export interface Job {
  id: string;
  posterId: string;
  title: string;
  description: string;
  skillTags: string[];
  budgetMin: number;
  budgetMax: number;
  status: JobStatus;
  acceptedBidId: string | null;
  collegeOnly: boolean;
  collegeId: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  poster?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    rating_avg: number;
  };
}

/**
 * Represents a bid placed on a job.
 */
export interface Bid {
  id: string;
  jobId: string;
  bidderId: string;
  amount: number;
  deliveryMinutes: number;
  message: string | null;
  status: BidStatus;
  createdAt: string;
  updatedAt: string;
  bidder?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    rating_avg: number;
  };
}

/**
 * Possible statuses for a job.
 */
export type JobStatus =
  | 'open'
  | 'in_progress'
  | 'delivered'
  | 'completed'
  | 'expired'
  | 'cancelled';

/**
 * Possible statuses for a bid.
 */
export type BidStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

/**
 * Job status enum for use as constants.
 */
export const JOB_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  DELIVERED: 'delivered',
  COMPLETED: 'completed',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
} as const;

/**
 * Bid status enum for use as constants.
 */
export const BID_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
} as const;
