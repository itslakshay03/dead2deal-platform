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

// Sign-in / registration: only failed attempts count, so a busy but valid user is never locked
// out. The per-IP ceiling is deliberately generous - a shared office or mobile NAT must not lock
// out everyone behind it - and the account-level guard below carries the real weight.
export const authLimiter = rateLimit({
  windowMs: minutes(env.RATE_LIMIT_WINDOW_MINUTES),
  limit: Math.max(env.AUTH_RATE_LIMIT_MAX, 60),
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

/**
 * Per-account sign-in backoff, on top of the per-IP limiter.
 *
 * The per-IP limiter alone gets this wrong in both directions: a shared office or mobile NAT
 * hits the ceiling and locks out everyone behind it, while an attacker with a handful of
 * addresses gets a fresh budget on each. So the IP ceiling is generous, and the account itself
 * carries a failure count: five wrong passwords within the window and each further attempt has
 * to wait, doubling from 30 seconds up to 15 minutes, cleared the moment a sign-in succeeds.
 *
 * State is per process. That is honest for the current single-instance host; a second instance
 * would need this in Redis, and the comment says so rather than pretending otherwise.
 */
const ACCOUNT_WINDOW_MS = minutes(15);
const ACCOUNT_FREE_ATTEMPTS = 5;
const accountFailures = new Map();

const pruneAccounts = () => {
  const now = Date.now();
  for (const [key, entry] of accountFailures) {
    if (now - entry.last > ACCOUNT_WINDOW_MS) accountFailures.delete(key);
  }
};

export function accountLoginGuard(req, res, next) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) return next();
  pruneAccounts();
  const entry = accountFailures.get(email);
  if (!entry || entry.count < ACCOUNT_FREE_ATTEMPTS) return next();

  const over = entry.count - ACCOUNT_FREE_ATTEMPTS;
  const waitMs = Math.min(30_000 * 2 ** over, minutes(15));
  const elapsed = Date.now() - entry.last;
  if (elapsed >= waitMs) return next();

  const retryAfter = Math.ceil((waitMs - elapsed) / 1000);
  res.setHeader('Retry-After', String(retryAfter));
  return res.status(429).json({
    success: false,
    message: `Too many failed sign-in attempts for this account. Try again in ${Math.ceil(retryAfter / 60)} minute(s), or reset your password.`,
    retryAfter,
  });
}

/** Records a failed sign-in for an account; called by the auth controller. */
export function recordAccountFailure(email) {
  const key = String(email || '').trim().toLowerCase();
  if (!key) return;
  const entry = accountFailures.get(key) || { count: 0, last: 0 };
  accountFailures.set(key, { count: entry.count + 1, last: Date.now() });
}

/** Clears the count for an account after a successful sign-in. */
export function clearAccountFailures(email) {
  const key = String(email || '').trim().toLowerCase();
  if (key) accountFailures.delete(key);
}
