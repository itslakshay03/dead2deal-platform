import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const minutes = (n) => n * 60 * 1000;

const limitBody = (message) => ({ success: false, message });

// Broad ceiling for every API route.
export const globalLimiter = rateLimit({
  windowMs: minutes(env.RATE_LIMIT_WINDOW_MINUTES),
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Uptime monitors must not be throttled.
  skip: (req) => req.path === '/health',
  message: limitBody('Too many requests. Please slow down and try again shortly.'),
});

// Sign-in / registration: only failed attempts count, so a busy but valid user is never locked out.
export const authLimiter = rateLimit({
  windowMs: minutes(env.RATE_LIMIT_WINDOW_MINUTES),
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: limitBody('Too many sign-in attempts. Please wait a few minutes and try again.'),
});

// Password reset: stricter and slower, because it sends email.
export const passwordResetLimiter = rateLimit({
  windowMs: minutes(60),
  limit: env.PASSWORD_RESET_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limitBody('Too many password reset requests. Please try again later.'),
});

// Money-touching writes: a tighter ceiling than the global one, because a loop or a bug here
// creates payment intents and orders rather than just reading pages.
export const moneyWriteLimiter = rateLimit({
  windowMs: minutes(10),
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limitBody('Too many payment attempts. Please wait a few minutes and try again.'),
});
