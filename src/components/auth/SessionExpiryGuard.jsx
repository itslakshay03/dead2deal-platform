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
export default function SessionExpiryGuard() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onExpired = () => {
      const path = `${location.pathname}${location.search || ''}`;
      const isAdminArea = location.pathname.startsWith('/admin');
      const isAlreadyThere = location.pathname === '/login' || location.pathname === '/admin-login';
      if (isAlreadyThere) return;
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
