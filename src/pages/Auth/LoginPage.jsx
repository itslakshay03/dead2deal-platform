import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../components/auth/AuthLayout';
import f from '../../components/auth/AuthForm.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

/* ── Validation ── */
function validate(email, password) {
  const errs = {};
  if (!email.trim())                     errs.email    = 'Email is required.';
  else if (!/\S+@\S+\.\S+/.test(email)) errs.email    = 'Enter a valid email address.';
  if (!password)                         errs.password = 'Password is required.';
  return errs;
}

export default function LoginPage() {
  usePageMeta({
    title: 'Sign in | Dead2Deal',
    description: 'Sign in to your Dead2Deal account to manage listings, offers and orders.',
  });
  // Set by the API client when a refresh fails, so an expired session is explained.
  const [sessionEnded, setSessionEnded] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem('dead2deal_session_expired')) {
        setSessionEnded(true);
        localStorage.removeItem('dead2deal_session_expired');
      }
    } catch {
      // No storage: nothing to explain.
    }
  }, []);

  const { login, isAuthenticated, role } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from?.pathname || null;

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [remember, setRemember] = useState(false);
  const [errors,   setErrors]   = useState({});
  const [apiError, setApiError] = useState('');
  const [loading,  setLoading]  = useState(false);

  // If already authenticated, redirect immediately
  React.useEffect(() => {
    if (isAuthenticated) {
      const defaultDest = role === 'admin' ? '/admin' : (role === 'seller' ? '/dashboard' : '/marketplace');
      navigate(from || defaultDest, { replace: true });
    }
  }, [isAuthenticated, role, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = validate(email, password);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (!result.success) {
      setApiError(result.error);
      return;
    }

    // Redirect based on role
    const defaultDest = result.user.role === 'admin' ? '/admin' : (result.user.role === 'seller' ? '/dashboard' : '/marketplace');
    const dest = from || defaultDest;
    navigate(dest, { replace: true });
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your inventory or discover B2B deals."
      altText="Don't have an account?"
      altLinkText="Create one"
      altLinkTo="/signup"
    >
      <div className={f.authCard}>

        {/* Why the user is here: a session that ended is not the same as never having signed in. */}
        {sessionEnded && (
          <div className={f.kycNotice} role="status">
            <span>⏱️</span>
            <span>Your session ended. Please sign in again.</span>
          </div>
        )}

        {/* API error */}
        {apiError && (
          <div className={f.alertError} role="alert">
            <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* Email */}
          <div className={f.fieldGroup}>
            <label className={f.label} htmlFor="login-email">
              Business Email <span className={f.required}>*</span>
            </label>
            <div className={f.inputWrap}>
              <input
                id="login-email"
                type="email"
                className={`${f.input} ${errors.email ? f.inputError : ''}`}
                placeholder="you@company.com"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })); }}
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby="login-email-err"
              />
            </div>
            {errors.email && <p className={f.errorMsg} id="login-email-err"><AlertCircle size={11} />{errors.email}</p>}
          </div>

          {/* Password */}
          <div className={f.fieldGroup}>
            <label className={f.label} htmlFor="login-password">
              Password <span className={f.required}>*</span>
            </label>
            <div className={f.inputWrap}>
              <input
                id="login-password"
                type={showPwd ? 'text' : 'password'}
                className={`${f.input} ${f.inputPadRight} ${errors.password ? f.inputError : ''}`}
                placeholder="Enter your password"
                value={password}
                onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                aria-describedby="login-pw-err"
              />
              <button
                type="button"
                className={f.eyeBtn}
                onClick={() => setShowPwd(p => !p)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <p className={f.errorMsg} id="login-pw-err"><AlertCircle size={11} />{errors.password}</p>}
          </div>

          {/* Remember me + Forgot */}
          <div className={f.rememberRow}>
            <label className={f.checkboxRow}>
              <input
                type="checkbox"
                className={f.checkbox}
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                id="login-remember"
              />
              <span className={f.checkboxLabel}>Remember me</span>
            </label>
            <Link to="/forgot-password" className={f.forgotLink}>Forgot password?</Link>
          </div>

          {/* Submit */}
          <button
            type="submit"
            id="login-submit-btn"
            className={f.submitBtn}
            disabled={loading}
          >
            {loading ? <span className={f.spinner} /> : null}
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {/* Divider */}
        <div className={f.divider}>
          <div className={f.dividerLine} />
          <span className={f.dividerText}>or</span>
          <div className={f.dividerLine} />
        </div>

        {/* Google placeholder */}
        <button
          id="login-google-btn"
          className={f.googleBtn}
          disabled
          aria-disabled="true"
          title="Google login — coming soon"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>

      </div>
    </AuthLayout>
  );
}
