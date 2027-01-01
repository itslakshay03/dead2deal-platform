import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../components/auth/AuthLayout';
import f from '../../components/auth/AuthForm.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

export default function ResetPasswordPage() {
  usePageMeta({
    title: 'Choose a new password | Dead2Deal',
    description: 'Set a new password for your Dead2Deal account.',
  });
  const { resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Both passwords must match.');
      return;
    }

    setLoading(true);
    const result = await resetPassword(token, password);
    setLoading(false);

    if (!result.success) {
      setError(result.error);
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/login', { replace: true }), 2500);
  };

  // A token that cannot be a real one (a truncated or hand-edited link) is an invalid link, not a
  // missing field: say that instead of asking the person to retype something.
  if (!token || token.length < 20) {
    return (
      <AuthLayout
        title="This reset link is invalid"
        subtitle="The link is incomplete or has expired. Request a new one and use the newest email."
        altText="Need a new link?"
        altLinkText="Request another reset email"
        altLinkTo="/forgot-password"
      >
        <div className={f.authCard}>
          <div className={f.alertSuccess} role="alert">
            <div className={f.alertSuccessIcon}>⚠️</div>
            <strong>This link cannot be used</strong>
            <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-600)', textAlign: 'center' }}>
              Open the link from your reset email, or request a new one.
            </p>
            <Link to="/forgot-password" style={{ marginTop: 'var(--space-2)' }}>
              <button className={f.submitBtn} style={{ marginTop: 0 }}>
                <ArrowLeft size={16} /> Request a new link
              </button>
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick something you have not used before."
      altText="Remembered it?"
      altLinkText="Back to sign in"
      altLinkTo="/login"
    >
      <div className={f.authCard}>
        {done ? (
          <div className={f.alertSuccess} role="status">
            <div className={f.alertSuccessIcon}>✅</div>
            <strong>Password updated</strong>
            <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-600)', textAlign: 'center' }}>
              You can now sign in with your new password. Taking you to the sign-in page…
            </p>
            <Link to="/login" style={{ marginTop: 'var(--space-2)' }}>
              <button className={f.submitBtn} style={{ marginTop: 0 }}>
                Go to sign in
              </button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className={f.fieldGroup}>
              <label className={f.label} htmlFor="reset-password">
                New password <span className={f.required}>*</span>
              </label>
              <div className={f.inputWrap}>
                <input
                  id="reset-password"
                  type="password"
                  className={f.input}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  autoComplete="new-password"
                  autoFocus
                />
              </div>
            </div>

            <div className={f.fieldGroup}>
              <label className={f.label} htmlFor="reset-password-confirm">
                Confirm new password <span className={f.required}>*</span>
              </label>
              <div className={f.inputWrap}>
                <input
                  id="reset-password-confirm"
                  type="password"
                  className={`${f.input} ${error ? f.inputError : ''}`}
                  placeholder="Repeat your new password"
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                  autoComplete="new-password"
                />
              </div>
              {error && <p className={f.errorMsg}><AlertCircle size={11} />{error}</p>}
            </div>

            <button type="submit" id="reset-submit-btn" className={f.submitBtn} disabled={loading}>
              {loading ? <span className={f.spinner} /> : <KeyRound size={16} />}
              {loading ? 'Saving…' : 'Set new password'}
            </button>

            <Link to="/forgot-password" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', textAlign: 'center' }}>
              Request a new link instead
            </Link>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
