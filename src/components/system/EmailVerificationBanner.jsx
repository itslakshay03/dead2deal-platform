import React, { useEffect, useRef, useState } from 'react';
import { MailWarning } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';

/**
 * Asks a signed-in account to confirm its email address.
 *
 * It reads the state from the server rather than assuming: the banner appears only when the
 * API says this account is unconfirmed. When no mail service is configured it says so plainly
 * instead of offering a button that could not send anything. Dismissing hides it for this
 * browser session; it comes back on the next visit until the address is confirmed.
 */
const DISMISS_KEY = 'd2d.emailBanner.dismissed';

export default function EmailVerificationBanner() {
  const { isAuthenticated, user } = useAuth();
  const [state, setState] = useState(null); // { verified, mailConfigured }
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    if (!isAuthenticated) { setState(null); return undefined; }
    let cancelled = false;
    apiClient
      .get('/auth/email-verification')
      .then((res) => { if (!cancelled) setState({ verified: Boolean(res?.verified), mailConfigured: Boolean(res?.mailConfigured) }); })
      .catch(() => { if (!cancelled) setState(null); });
    return () => { cancelled = true; };
  }, [isAuthenticated, user?.id]);

  // Only worth a banner when the person can act on it. With no mail service the link cannot be
  // sent at all, so the notice would nag every account on every page and change nothing; that
  // state belongs in the client-inputs list, not in the product's face.
  const visible = Boolean(isAuthenticated && state && !state.verified && state.mailConfigured && !dismissed);

  // The bar is fixed to the bottom of the viewport, so the page gets exactly the space it takes.
  // A fixed 104px was not enough: on a narrow phone the bar wraps to 166-186px and covered the
  // hero, and on desktop it sat over the marketplace's Apply Filters button. The height is
  // measured and re-measured when the text reflows.
  const barRef = useRef(null);
  useEffect(() => {
    if (!visible) return undefined;
    const previous = document.body.style.paddingBottom;
    const cookieHeight = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--cookie-banner-height');
      const value = parseFloat(raw);
      return Number.isFinite(value) ? value : 0;
    };
    const apply = () => {
      const height = barRef.current?.offsetHeight || 0;
      document.body.style.paddingBottom = height ? `${height + cookieHeight() + 8}px` : previous;
      // Fixed panels (the portal sidebar) end above the bar rather than under it.
      document.documentElement.style.setProperty('--banner-height', height ? `${height}px` : '0px');
    };
    apply();
    // The cookie banner measures itself a moment later; re-run once it has.
    const late = setTimeout(apply, 300);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
    if (observer && barRef.current) observer.observe(barRef.current);
    window.addEventListener('resize', apply);
    return () => {
      clearTimeout(late);
      observer?.disconnect();
      window.removeEventListener('resize', apply);
      document.body.style.paddingBottom = previous;
      document.documentElement.style.setProperty('--banner-height', '0px');
    };
  }, [visible]);

  if (!visible) return null;

  const resend = async () => {
    setSending(true);
    setNote('');
    try {
      const res = await apiClient.post('/auth/resend-verification', {});
      setNote(res?.delivery?.sent ? 'A new link is on its way.' : (res?.delivery?.note || 'The link was prepared, but no mail could be sent.'));
    } catch (err) {
      setNote(err?.message || 'That did not go through. Try again in a moment.');
    } finally {
      setSending(false);
    }
  };

  const dismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* private mode: the banner simply stays */ }
  };

  return (
    <div
      ref={barRef}
      role="status"
      style={{
        position: 'fixed',
        // Above the cookie banner when both are up: one bar each, no overlap.
        bottom: 'var(--cookie-banner-height, 0px)',
        left: 0,
        right: 0,
        zIndex: 210,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 10,
        alignItems: 'center',
        background: '#eff6ff',
        borderTop: '1px solid #bfdbfe',
        padding: '8px 14px',
        fontFamily: 'Inter, system-ui, sans-serif',
        boxShadow: '0 -6px 18px rgba(15, 23, 42, 0.08)',
      }}
    >
      <MailWarning size={18} style={{ color: '#1d4ed8', flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#1e3a8a' }}>Confirm your email address</p>
        {/* One short line: the long version wrapped to three lines on a phone and the bar took a
            fifth of the screen, sitting over the cart totals. */}
        <p style={{ margin: '2px 0 0', fontSize: 12.5, lineHeight: 1.4, color: '#1e3a8a' }}>
          {user?.email || 'Your address'} is not confirmed yet.
        </p>
        {note && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#1e40af' }}>{note}</p>}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 'auto', flexShrink: 0 }}>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          style={{ border: '1px solid #93c5fd', background: '#fff', color: '#1d4ed8', fontWeight: 600, fontSize: 13, padding: '6px 12px', minHeight: 44, borderRadius: 8, whiteSpace: 'nowrap', cursor: sending ? 'progress' : 'pointer' }}
        >
          {sending ? 'Sending…' : 'Send the link again'}
        </button>
        <button
          type="button"
          onClick={dismiss}
          style={{ border: 'none', background: 'transparent', color: '#1e40af', fontSize: 13, minHeight: 44, padding: '0 8px', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
