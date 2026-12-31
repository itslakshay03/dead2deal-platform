import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../components/auth/AuthLayout';
import f from '../../components/auth/AuthForm.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

export default function ForgotPasswordPage() {
  usePageMeta({
    title: 'Reset your password | Dead2Deal',
    description: 'Ask for a password reset link for your Dead2Deal account.',
  });
  const { forgotPassword } = useAuth();
  const [email,   setEmail]   = useState('');
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [delivery, setDelivery] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Email is required.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    const result = await forgotPassword(email);
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Could not send the reset link. Please try again.');
      return;
    }
    setDelivery(result.delivery || null);
    setSuccess(true);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your business email and we'll send a reset link."
      altText="Remember your password?"
      altLinkText="Back to sign in"
      altLinkTo="/login"
    >
      <div className={f.authCard}>

        {success ? (
          /* Success state */
          <>
          <div className={f.alertSuccess} role="status">
            <div className={f.alertSuccessIcon}>📬</div>
            <strong>{delivery && delivery.configured === false ? 'Request recorded' : 'Check your inbox'}</strong>
            <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-600)', textAlign: 'center' }}>
              If <strong>{email}</strong> is registered on Dead2Deal, a password reset link has been prepared.
              {delivery && delivery.configured === false
                ? ' This server cannot send email yet, so nothing was delivered to an inbox.'
                : ' Please check your spam folder if you do not see it.'}
            </p>
            <Link to="/login" style={{ marginTop: 'var(--space-2)' }}>
              <button
                id="forgot-back-btn"
                className={f.submitBtn}
                style={{ marginTop: 0 }}
              >
                <ArrowLeft size={16} /> Back to Sign In
              </button>
            </Link>
          </div>

          {delivery && delivery.configured === false && (
            <p style={{
              margin: '12px 0 0', fontSize: 13, lineHeight: 1.5, color: '#92400e',
              background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 12px',
            }}>
              {delivery.note}
            </p>
          )}
          </>
) : (
          /* Email input state */
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className={f.fieldGroup}>
              <label className={f.label} htmlFor="forgot-email">
                Business Email <span className={f.required}>*</span>
              </label>
              <div className={f.inputWrap}>
                <input
                  id="forgot-email"
                  type="email"
                  className={`${f.input} ${error ? f.inputError : ''}`}
                  placeholder="you@company.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  autoComplete="email"
                  autoFocus
                />
              </div>
              {error && <p className={f.errorMsg}><AlertCircle size={11} />{error}</p>}
            </div>

            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-600)', margin: 0 }}>
              For security reasons, we don't confirm whether an email address exists in our system.
            </p>

            <button
              type="submit"
              id="forgot-submit-btn"
              className={f.submitBtn}
              disabled={loading}
            >
              {loading ? <span className={f.spinner} /> : <Mail size={16} />}
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>

            <Link to="/login" style={{ textDecoration: 'none' }}>
              <button
                type="button"
                style={{
                  width: '100%', padding: 'var(--space-3)', background: 'none',
                  border: '1.5px solid var(--color-gray-200)', borderRadius: 'var(--radius-lg)',
                  fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-gray-600)', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', gap: 'var(--space-2)'
                }}
              >
                <ArrowLeft size={15} /> Back to Sign In
              </button>
            </Link>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
