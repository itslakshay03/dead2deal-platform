import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { apiClient, apiConfig } from '../../services/apiClient';

/**
 * Says out loud when there is no API behind this build.
 *
 * On the deployed preview there is no hosted API yet, so every data screen is empty. Without
 * this banner a visitor sees sign-in failing and empty tables, and reads that as the platform
 * being broken. The banner only appears when the API is genuinely unreachable, and it names
 * what is missing so the client can see what to provide.
 */
let healthCheckStarted = false;

export default function BackendStatusBanner() {
  const [status, setStatus] = useState(apiConfig.isConfigured ? 'checking' : 'unconfigured');

  useEffect(() => {
    if (!apiConfig.isConfigured) return undefined;
    let cancelled = false;
    // After first paint, not before it: the check used to fire on mount and the page's first
    // render waited behind a request that can take a second on a cold API.
    // Once per tab session: the API does not change between pages, and the check cost a request
    // on every navigation.
    try {
      if (sessionStorage.getItem('d2d_health_checked') === 'ok') {
        setStatus('ok');
        return undefined;
      }
    } catch {
      /* storage unavailable; fall through and check */
    }
    if (healthCheckStarted) { setStatus('ok'); return undefined; }
    healthCheckStarted = true;
    const run = () => {
      apiClient
        .checkHealth()
        .then(() => { if (!cancelled) { setStatus('ok'); try { sessionStorage.setItem('d2d_health_checked', 'ok'); } catch { /* ignore */ } } })
        .catch(() => { if (!cancelled) setStatus('down'); });
    };
    const idle = typeof requestIdleCallback === 'function' ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 2500);
    return () => {
      cancelled = true;
      if (typeof cancelIdleCallback === 'function') cancelIdleCallback(idle);
      clearTimeout(idle);
    };
  }, []);

  if (status === 'ok' || status === 'checking') return null;

  const title = status === 'unconfigured'
    ? 'Preview build: no backend is connected yet'
    : 'Preview build: the platform API is not answering';

  const body = status === 'unconfigured'
    ? 'The platform\u2019s API is not hosted yet, so signing in and every data screen will come up empty. Nothing on this page is broken. Once the API is hosted, its address goes into the build as VITE_API_BASE_URL and the site is rebuilt against it.'
    : 'The API address is set but nothing answered there, so signing in and every data screen will come up empty. The API needs to be running and reachable from this site before the platform can be used.';

  return (
    <div
      role="status"
      style={{
        // The public navbar is fixed to the top, so the notice sits along the bottom where
        // nothing covers it.
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 200,
        boxShadow: '0 -6px 18px rgba(15, 23, 42, 0.08)',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        background: '#fffbeb',
        borderBottom: '1px solid #fde68a',
        padding: '12px 20px',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <AlertTriangle size={18} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
      <div>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#92400e' }}>{title}</p>
        <p style={{ margin: '3px 0 0', fontSize: 13, lineHeight: 1.5, color: '#92400e' }}>{body}</p>
      </div>
    </div>
  );
}
