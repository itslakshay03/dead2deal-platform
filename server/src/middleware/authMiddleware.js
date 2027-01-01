import { verifyAccessToken } from '../utils/jwt.js';
import { db } from '../config/db.js';
import { isDatabaseUnavailable, SERVICE_UNAVAILABLE_MESSAGE } from './errorMiddleware.js';
import { readCookie, ACCESS_COOKIE } from '../utils/sessionCookies.js';

/**
 * Middleware to require and verify a valid JWT access token.
 */
export async function requireAuth(req, res, next) {
  try {
    // The browser sends the session as an httpOnly cookie. A Bearer header is still accepted for
    // scripts and other non-browser clients that have no cookie jar.
    const authHeader = req.headers.authorization;
    const cookieToken = readCookie(req, ACCESS_COOKIE);
    if ((!authHeader || !authHeader.startsWith('Bearer ')) && !cookieToken) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Sign in first.',
      });
    }

    const token = cookieToken || (authHeader ? authHeader.split(' ')[1] : null);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Bearer token is required.',
      });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Access token has expired. Please refresh your session.',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid access token.',
      });
    }

    // Lookup user in database
    const user = await db.user.findUnique({
      where: { id: decoded.id },
      include: { company: true },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User associated with this token no longer exists.',
      });
    }

    if (user.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        message: 'Account has been suspended. Please contact platform support.',
      });
    }

    // A token issued before the account's cutoff belongs to a session that signed out. Without
    // this, signing out only stopped the refresh: the access token kept working until it expired.
    // Compared in whole seconds, because that is what a JWT carries: a token issued in the same
    // second as the sign-out is a fresh sign-in, not the one that ended.
    if (user.tokenValidFrom && decoded.iat
      && decoded.iat < Math.floor(new Date(user.tokenValidFrom).getTime() / 1000)) {
      return res.status(401).json({
        success: false,
        message: 'This session has ended. Sign in again.',
      });
    }

    // Exclude password hash from req.user
    const { password: _legacyPassword, passwordHash: _passwordHash, ...sanitizedUser } = user;
    req.user = sanitizedUser;
    next();
  } catch (error) {
    console.error('requireAuth middleware error:', error);
    // A database outage is not a failed authentication, and telling the caller it was is
    // misleading. Say what actually happened.
    if (isDatabaseUnavailable(error)) {
      return res.status(503).json({
        success: false,
        message: SERVICE_UNAVAILABLE_MESSAGE,
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication verification.',
    });
  }
}

/**
 * Middleware to enforce role-based access control.
 * @param  {...string} allowedRoles - e.g. 'SELLER', 'BUYER', 'ADMIN'
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required prior to role verification.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        // No role matrix in the response: the caller learns that the action is not theirs, not
        // which roles exist on the platform.
        message: 'You do not have access to this action.',
      });
    }

    next();
  };
}
