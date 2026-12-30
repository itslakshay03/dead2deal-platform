import { env } from '../config/env.js';

/**
 * The session lives in two httpOnly cookies.
 *
 * Why cookies: the tokens used to be kept in localStorage, where any cross-site scripting on the
 * page could read them. An httpOnly cookie cannot be read by script at all, so a script injection
 * can still act as the user while the page is open, but it cannot walk away with a token and use
 * it later from somewhere else.
 *
 * The browser talks to the API from a different site (the app on Pages, the API on its own host),
 * so the cookies are SameSite=None with Secure in production, and Lax on a local dev server where
 * there is no TLS. Both are httpOnly either way.
 */
export const ACCESS_COOKIE = 'd2d_at';
export const REFRESH_COOKIE = 'd2d_rt';

/**
 * Whether the browser reached us over HTTPS decides the cookie policy, not NODE_ENV: a hosted
 * API behind a proxy may not set NODE_ENV at all, and a cross-site cookie that is not Secure is
 * dropped by the browser, which would silently break sign-in on the live site.
 */
function isHttps(req) {
  if (!req) return env.NODE_ENV === 'production';
  return Boolean(req.secure) || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function baseOptions(req) {
  const secure = isHttps(req);
  return {
    httpOnly: true,
    secure,
    // A cross-site request (the app on Pages, the API on its own host) needs SameSite=None, and
    // None is only accepted together with Secure. On plain http there is no cross-site case to
    // support, so Lax is the safer choice.
    sameSite: secure ? 'none' : 'lax',
    path: '/',
  };
}

// Access tokens are short lived; the refresh token outlives them, as the stored row does.
const ACCESS_MAX_AGE_MS = 1000 * 60 * 30;
const REFRESH_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

export function setSessionCookies(req, res, { accessToken, refreshToken }) {
  const options = baseOptions(req);
  if (accessToken) res.cookie(ACCESS_COOKIE, accessToken, { ...options, maxAge: ACCESS_MAX_AGE_MS });
  if (refreshToken) res.cookie(REFRESH_COOKIE, refreshToken, { ...options, maxAge: REFRESH_MAX_AGE_MS });
}

export function clearSessionCookies(req, res) {
  const options = baseOptions(req);
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
}

/**
 * Reads one cookie without cookie-parser, which is not a dependency of this build. The header is
 * a semicolon-separated list of name=value; the value is URI-encoded by Express when it is set.
 */
export function readCookie(req, name) {
  const header = req?.headers?.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== name) continue;
    const raw = part.slice(index + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

export default { setSessionCookies, clearSessionCookies, readCookie, ACCESS_COOKIE, REFRESH_COOKIE };
