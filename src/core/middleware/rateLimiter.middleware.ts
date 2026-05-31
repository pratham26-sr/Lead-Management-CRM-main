import rateLimit from 'express-rate-limit';

import { env } from '../../config/app.config';

/**
 * Global rate limiter — applies to all routes.
 * 100 requests per 15 seconds per IP.
 */
export const globalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: `Too many requests from this IP, please try again after ${Math.ceil(env.RATE_LIMIT_WINDOW_MS / 1000)} seconds`,
  },
  skip: (req) => req.path === '/health',
});

/**
 * Auth rate limiter — stricter limit for auth endpoints.
 * 5 requests per 15 seconds per IP to prevent brute-force.
 */
export const authRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: `Too many authentication attempts, please try again after ${Math.ceil(env.RATE_LIMIT_WINDOW_MS / 1000)} seconds`,
  },
  skipSuccessfulRequests: false,
});

/**
 * API rate limiter — moderate limit for API endpoints.
 * 200 requests per 15 seconds per IP.
 */
export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX * 2,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'API rate limit exceeded, please try again later',
  },
});
