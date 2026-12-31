import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Sends the person to sign in when their session dies mid-action, remembering where they were.
 *
 * The API client refreshes the token silently when it can. When it cannot, it clears the tokens
 * and fires this event; without a listener the page stays put and every request keeps failing,
 * which reads as a broken site rather than an expired session. The destination is kept in the
 * router state so the sign-in page can send them straight back to it.
 */
/**
 * Pages that work without a session. An expired session on one of these is not an error: the
 * visitor keeps reading, and only a page that needs the account sends them to sign in.
 */
const PUBLIC_PATHS = [
  /^\/$/,
  /^\/marketplace(\/.*)?$/,
  /^\/sellers\/.*$/,
  /^\/about$/,
  /^\/how-it-works$/,
  /^\/resources$/,
  /^\/faq$/,
  /^\/contact$/,
  /^\/terms$/,
  /^\/privacy$/,
  /^\/refund-policy$/,
  /^\/login$/,
  /^\/signup$/,
  /^\/forgot-password$/,
  /^\/reset-password$/,
  /^\/verify-email$/,
  /^\/admin-login$/,
];

const isPublic = (pathname) => PUBLIC_PATHS.some((pattern) => pattern.test(pathname));

export default function SessionExpiryGuard() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onExpired = () => {
      const path = `${location.pathname}${location.search || ''}`;
      const isAdminArea = location.pathname.startsWith('/admin');
      const isAlreadyThere = location.pathname === '/login' || location.pathname === '/admin-login';
      // A visitor reading a public page is not sent to sign in because a stale token expired.
      if (isAlreadyThere || isPublic(location.pathname)) return;
      navigate(isAdminArea ? '/admin-login' : '/login', {
        replace: true,
        state: { from: { pathname: path } },
      });
    };

    window.addEventListener('dead2deal:session-expired', onExpired);
    return () => window.removeEventListener('dead2deal:session-expired', onExpired);
  }, [location.pathname, location.search, navigate]);

  return null;
}
