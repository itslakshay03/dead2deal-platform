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
      const sellerOnly = /^\/(dashboard|inventory|settings|analytics|buyer-matching)/.test(from || '');
      const adminOnly = /^\/admin/.test(from || '');
      const dest = from && !(sellerOnly && role !== 'seller') && !(adminOnly && role !== 'admin') ? from : defaultDest;
      navigate(dest, { replace: true });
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

    // Redirect based on role. A person who was sent to sign in from a page their role cannot use
    // (a buyer who typed a seller route) landed back on that page and was told it was not for
    // them; the return address is only used when the role can actually open it.
    const role = result.user.role;
    const defaultDest = role === 'admin' ? '/admin' : (role === 'seller' ? '/dashboard' : '/marketplace');
    const sellerOnly = /^\/(dashboard|inventory|settings|analytics|buyer-matching)/.test(from || '');
    const adminOnly = /^\/admin/.test(from || '');
    const dest = from && !(sellerOnly && role !== 'seller') && !(adminOnly && role !== 'admin') ? from : defaultDest;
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


      </div>
    </AuthLayout>
  );
}
