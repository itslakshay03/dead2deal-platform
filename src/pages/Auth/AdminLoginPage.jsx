import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Lock, Eye, EyeOff, AlertCircle, ShieldAlert, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './AdminLogin.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

function validate(email, password) {
  const errs = {};
  if (!email.trim()) {
    errs.email = 'Administrator email is required.';
  } else if (!/\S+@\S+\.\S+/.test(email)) {
    errs.email = 'Enter a valid corporate email address.';
  }
  if (!password) {
    errs.password = 'Password is required.';
  }
  return errs;
}

export default function AdminLoginPage() {
  usePageMeta({
    title: 'Admin sign-in | Dead2Deal',
    description: 'Sign in to the Dead2Deal operations desk.',
  });
  const { loginAdmin, isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  // If already authenticated, redirect to appropriate portal
  useEffect(() => {
    if (isAuthenticated) {
      if (role === 'admin') {
        navigate(from.startsWith('/admin') ? from : '/admin', { replace: true });
      } else if (role === 'seller') {
        navigate('/dashboard', { replace: true });
      } else if (role === 'buyer') {
        navigate('/marketplace', { replace: true });
      }
    }
  }, [isAuthenticated, role, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = validate(email, password);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const result = await loginAdmin(email, password);
    setLoading(false);

    if (!result.success) {
      setApiError(result.error);
      return;
    }

    navigate(from.startsWith('/admin') ? from : '/admin', { replace: true });
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.loginContainer}>
        {/* Brand Header */}
        <div className={styles.brandHeader}>
          <div className={styles.logoBadge}>D</div>
          <h1 className={styles.brandName}>Dead2Deal Marketplace</h1>
          <div className={styles.securityTag}>
            <Shield size={12} />
            <span>Operations &amp; Compliance Access</span>
          </div>
        </div>

        {/* Card */}
        <div className={styles.card}>
          <div className={styles.cardTitles}>
            <h2 className={styles.heading}>Admin Portal</h2>
            <p className={styles.subheading}>Secure platform administration access</p>
          </div>

          {/* Security Banner */}
          <div className={styles.securityNotice}>
            <ShieldAlert size={16} color="#38bdf8" style={{ flexShrink: 0, marginTop: 1 }} />
            <span className={styles.securityNoticeText}>
              Authorized Dead2Deal administrators only. All access attempts and operational actions are audited.
            </span>
          </div>

          {/* Error alert */}
          {apiError && (
            <div className={styles.alertError} role="alert">
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            {/* Email Field */}
            <div className={styles.fieldGroup}>
              <label className={styles.label} htmlFor="admin-email">
                Administrator Email
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="admin-email"
                  type="email"
                  className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
                  placeholder="admin@dead2deal.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })); }}
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  aria-describedby="admin-email-err"
                />
              </div>
              {errors.email && (
                <p className={styles.errorMsg} id="admin-email-err">
                  <AlertCircle size={11} /> {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className={styles.fieldGroup}>
              <label className={styles.label} htmlFor="admin-password">
                Security Password
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="admin-password"
                  type={showPwd ? 'text' : 'password'}
                  className={`${styles.input} ${styles.inputPadRight} ${errors.password ? styles.inputError : ''}`}
                  placeholder="Enter administrator password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  aria-describedby="admin-pwd-err"
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPwd(p => !p)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className={styles.errorMsg} id="admin-pwd-err">
                  <AlertCircle size={11} /> {errors.password}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              id="admin-login-submit-btn"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? <span className={styles.spinner} /> : <KeyRound size={15} />}
              {loading ? 'Authenticating Security Session…' : 'Sign In to Operations Desk'}
            </button>
          </form>

          <p className={styles.footerText}>
            Dead2Deal Operations Desk • Restrictive Access Environment
          </p>
        </div>
      </div>
    </div>
  );
}
