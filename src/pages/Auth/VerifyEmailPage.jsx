import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout';
import f from '../../components/auth/AuthForm.module.css';
import { apiClient } from '../../services/apiClient';
import { usePageMeta } from '../../hooks/usePageMeta';

/**
 * The page the confirmation link opens.
 *
 * It reports exactly what the server said: confirmed, already confirmed, expired or not valid.
 * It never says "your email is verified" on the strength of having opened a URL.
 */
export default function VerifyEmailPage() {
  usePageMeta({
    title: 'Confirm your email | Dead2Deal',
    description: 'Confirm the email address on your Dead2Deal account.',
  });
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState({ status: token ? 'working' : 'missing', message: '' });
  // One confirmation attempt per token: a second call would consume the link and report "already confirmed".
  const attempted = useRef('');

  useEffect(() => {
    if (!token) return;
    if (attempted.current === token) return;
    attempted.current = token;
    apiClient
      .post('/auth/verify-email', { token })
      .then((res) => {
        setState({
          status: res?.alreadyVerified ? 'already' : 'done',
          message: res?.message || 'Email address confirmed.',
        });
      })
      .catch((err) => {
        setState({ status: 'failed', message: err?.message || 'This confirmation link is not valid.' });
      });
  }, [token]);

  const good = state.status === 'done' || state.status === 'already';

  return (
    <AuthLayout
      title="Confirm your email"
      subtitle="One click, and buyers and sellers know the address reaches you."
      altText="Signed in already?"
      altLinkText="Back to your account"
      altLinkTo="/login"
    >
      <div className={f.authCard}>
        <div
          className={good ? f.alertSuccess : f.alertError}
          role="status"
          style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 'var(--space-2)' }}
        >
          <div className={f.alertSuccessIcon}>{good ? <CheckCircle2 size={26} color="#059669" /> : <AlertCircle size={26} color="#b91c1c" />}</div>
          <strong>
            {state.status === 'working' && 'Confirming…'}
            {state.status === 'done' && 'Email address confirmed'}
            {state.status === 'already' && 'Already confirmed'}
            {state.status === 'failed' && 'That link did not work'}
            {state.status === 'missing' && 'No confirmation link'}
          </strong>
          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-600)', textAlign: 'center' }}>
            {state.status === 'missing'
              ? 'Open the link from your email. If it has expired, sign in and ask for a new one from your account.'
              : state.message}
          </p>
          <Link to="/login" style={{ marginTop: 'var(--space-2)' }}>
            <button className={f.submitBtn} style={{ marginTop: 0 }}>Go to sign in</button>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
