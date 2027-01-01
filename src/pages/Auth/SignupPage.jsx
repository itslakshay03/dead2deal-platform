import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, ShoppingCart, Package2, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../components/auth/AuthLayout';
import f from '../../components/auth/AuthForm.module.css';
import styles from './SignupPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

const CATEGORIES = [
  'Industrial Machinery',
  'Electrical & Electronics',
  'Metals & Raw Materials',
  'Chemicals & Polymers',
  'Packaging Materials',
  'Automotive Components',
  'Furniture & Office Equipment',
  'Pharmaceuticals',
  'Textiles & Apparel',
  'Food & Beverages',
  'Construction & Infrastructure',
  'IT Equipment',
  'Other',
];

/* ── Validation ── */
function validateForm(data) {
  const errs = {};
  if (!data.name.trim())               errs.name     = 'Full name is required.';
  if (!data.company.trim())            errs.company  = 'Company name is required.';
  if (!data.email.trim())              errs.email    = 'Email is required.';
  else if (!/\S+@\S+\.\S+/.test(data.email)) errs.email = 'Enter a valid email address.';
  if (!data.phone.trim())              errs.phone    = 'Phone number is required.';
  else if (!/^\+?[\d\s\-()]{8,}$/.test(data.phone)) errs.phone = 'Enter a valid phone number.';
  if (!data.password)                  errs.password = 'Password is required.';
  else if (data.password.length < 8)   errs.password = 'Password must be at least 8 characters.';
  if (!data.confirm)                   errs.confirm  = 'Please confirm your password.';
  else if (data.confirm !== data.password) errs.confirm = 'Passwords do not match.';
  if (!data.category)                  errs.category = 'Please select a business category.';
  if (!data.location.trim())           errs.location = 'City / location is required.';
  if (!data.terms)                     errs.terms    = 'You must accept the Terms & Privacy Policy.';
  return errs;
}

/* ── Role Selector ── */
function RoleSelector({ value, onChange, error }) {
  return (
    <div className={styles.roleSelectorSection}>
      <p className={styles.roleQuestion}>What are you looking to do?</p>
      {error && <p className={f.errorMsg}><AlertCircle size={11} />{error}</p>}
      <div className={styles.roleCards}>
        <button
          type="button"
          id="role-buyer-btn"
          className={`${styles.roleCard} ${value === 'buyer' ? styles.roleCardActive : ''}`}
          onClick={() => onChange('buyer')}
          aria-pressed={value === 'buyer'}
        >
          <div className={`${styles.roleIcon} ${styles.roleIconBuyer}`}>
            <ShoppingCart size={28} />
          </div>
          <div className={styles.roleText}>
            <span className={styles.roleLabel}>Buy Inventory</span>
            <span className={styles.roleDesc}>
              Discover surplus &amp; dead stock at competitive prices from verified B2B sellers.
            </span>
          </div>
          {value === 'buyer' && <div className={styles.roleCheck}>✓</div>}
        </button>

        <button
          type="button"
          id="role-seller-btn"
          className={`${styles.roleCard} ${value === 'seller' ? styles.roleCardActive : ''}`}
          onClick={() => onChange('seller')}
          aria-pressed={value === 'seller'}
        >
          <div className={`${styles.roleIcon} ${styles.roleIconSeller}`}>
            <Package2 size={28} />
          </div>
          <div className={styles.roleText}>
            <span className={styles.roleLabel}>Sell Inventory</span>
            <span className={styles.roleDesc}>
              List your dead, slow-moving or surplus stock and recover maximum value.
            </span>
          </div>
          {value === 'seller' && <div className={styles.roleCheck}>✓</div>}
        </button>
      </div>
    </div>
  );
}

export default function SignupPage() {
  usePageMeta({
    title: 'Create an account | Dead2Deal',
    description: 'Create a Dead2Deal account as a buyer or a seller.',
  });
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [role,    setRole]    = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showCfm, setShowCfm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [errors,   setErrors]  = useState({});

  const [form, setForm] = useState({
    name: '', company: '', email: '', phone: '',
    password: '', confirm: '', category: '', location: '', terms: false,
  });

  React.useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  const setField = (key, val) => {
    setForm(p => ({ ...p, [key]: val }));
    setErrors(p => ({ ...p, [key]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    // Validate role
    if (!role) {
      setErrors(p => ({ ...p, role: 'Please select whether you want to buy or sell inventory.' }));
      return;
    }
    const errs = validateForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const result = await register({ ...form, role });
    setLoading(false);

    if (!result.success) {
      setApiError(result.error || 'Registration failed. Please try again.');
      return;
    }

    navigate(role === 'seller' ? '/dashboard' : '/marketplace', { replace: true });
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Dead2Deal — India's B2B platform for surplus inventory recovery."
      altText="Already have an account?"
      altLinkText="Sign in"
      altLinkTo="/login"
    >
      {/* Role selector (outside card so it feels prominent) */}
      <RoleSelector value={role} onChange={v => { setRole(v); setErrors(p => ({ ...p, role: '' })); }} error={errors.role} />

      {/* Registration form (shown once role is selected) */}
      {role && (
        <div className={f.authCard}>

          {/* API error */}
          {apiError && (
            <div className={f.alertError} role="alert">
              <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

            {/* Name + Company */}
            <div className={f.fieldRow}>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-name">Full Name <span className={f.required}>*</span></label>
                <input id="su-name" type="text" className={`${f.input} ${errors.name ? f.inputError : ''}`} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'su-name-error' : undefined}
                  placeholder="Rajesh Kumar"
                  value={form.name} onChange={e => setField('name', e.target.value)} maxLength={120} autoComplete="name" />
                {errors.name && <p className={f.errorMsg} id="su-name-error"><AlertCircle size={11}/>{errors.name}</p>}
              </div>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-company">Company Name <span className={f.required}>*</span></label>
                <input id="su-company" type="text" className={`${f.input} ${errors.company ? f.inputError : ''}`} aria-invalid={Boolean(errors.company)} aria-describedby={errors.company ? 'su-company-error' : undefined}
                  placeholder="ABC Industries Pvt. Ltd."
                  value={form.company} onChange={e => setField('company', e.target.value)} maxLength={160} autoComplete="organization" />
                {errors.company && <p className={f.errorMsg} id="su-company-error"><AlertCircle size={11}/>{errors.company}</p>}
              </div>
            </div>

            {/* Email + Phone */}
            <div className={f.fieldRow}>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-email">Business Email <span className={f.required}>*</span></label>
                <input id="su-email" type="email" className={`${f.input} ${errors.email ? f.inputError : ''}`} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'su-email-error' : undefined}
                  placeholder="you@company.com"
                  value={form.email} onChange={e => setField('email', e.target.value)} maxLength={254} autoComplete="email" />
                {errors.email && <p className={f.errorMsg} id="su-email-error"><AlertCircle size={11}/>{errors.email}</p>}
              </div>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-phone">Phone Number <span className={f.required}>*</span></label>
                <input id="su-phone" type="tel" className={`${f.input} ${errors.phone ? f.inputError : ''}`} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'su-phone-error' : undefined}
                  placeholder="+91 98765 43210"
                  value={form.phone} onChange={e => setField('phone', e.target.value)} maxLength={20} autoComplete="tel" />
                {errors.phone && <p className={f.errorMsg} id="su-phone-error"><AlertCircle size={11}/>{errors.phone}</p>}
              </div>
            </div>

            {/* Password + Confirm */}
            <div className={f.fieldRow}>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-password">Password <span className={f.required}>*</span></label>
                <div className={f.inputWrap}>
                  <input id="su-password" type={showPwd ? 'text' : 'password'}
                    className={`${f.input} ${f.inputPadRight} ${errors.password ? f.inputError : ''}`}
                    aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'su-password-error' : undefined}
                    placeholder="Min. 8 characters"
                    value={form.password} onChange={e => setField('password', e.target.value)} maxLength={128} autoComplete="new-password" />
                  <button type="button" className={f.eyeBtn} onClick={() => setShowPwd(p => !p)} aria-label="Toggle password">
                    {showPwd ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
                {errors.password && <p className={f.errorMsg} id="su-password-error"><AlertCircle size={11}/>{errors.password}</p>}
              </div>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-confirm">Confirm Password <span className={f.required}>*</span></label>
                <div className={f.inputWrap}>
                  <input id="su-confirm" type={showCfm ? 'text' : 'password'}
                    className={`${f.input} ${f.inputPadRight} ${errors.confirm ? f.inputError : ''}`}
                    aria-invalid={Boolean(errors.confirm)} aria-describedby={errors.confirm ? 'su-confirm-error' : undefined}
                    placeholder="Re-enter password"
                    value={form.confirm} onChange={e => setField('confirm', e.target.value)} maxLength={128} autoComplete="new-password" />
                  <button type="button" className={f.eyeBtn} onClick={() => setShowCfm(p => !p)} aria-label="Toggle confirm password">
                    {showCfm ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
                {errors.confirm && <p className={f.errorMsg} id="su-confirm-error"><AlertCircle size={11}/>{errors.confirm}</p>}
              </div>
            </div>

            {/* Category + Location */}
            <div className={f.fieldRow}>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-category">Business Category <span className={f.required}>*</span></label>
                <select id="su-category" className={`${f.select} ${errors.category ? f.inputError : ''}`}
                  aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'su-category-error' : undefined}
                  value={form.category} onChange={e => setField('category', e.target.value)}>
                  <option value="">Select category…</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {errors.category && <p className={f.errorMsg} id="su-category-error"><AlertCircle size={11}/>{errors.category}</p>}
              </div>
              <div className={f.fieldGroup}>
                <label className={f.label} htmlFor="su-location">City / Location <span className={f.required}>*</span></label>
                <input id="su-location" type="text" className={`${f.input} ${errors.location ? f.inputError : ''}`} aria-invalid={Boolean(errors.location)} aria-describedby={errors.location ? 'su-location-error' : undefined}
                  placeholder="Mumbai, MH"
                  value={form.location} onChange={e => setField('location', e.target.value)} maxLength={80} />
                {errors.location && <p className={f.errorMsg} id="su-location-error"><AlertCircle size={11}/>{errors.location}</p>}
              </div>
            </div>

            {/* KYC notice */}
            <div className={f.kycNotice}>
              <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                KYC verification will be completed after account creation. Complete your business verification to unlock all platform features.
              </span>
            </div>

            {/* Terms */}
            <div className={f.fieldGroup}>
              <label className={f.checkboxRow} htmlFor="su-terms">
                <input type="checkbox" className={f.checkbox} id="su-terms"
                  aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? 'su-terms-error' : undefined}
                  checked={form.terms} onChange={e => setField('terms', e.target.checked)} />
                <span className={f.checkboxLabel}>
                  I agree to the{' '}
                  <Link to="/terms" target="_blank" className={f.checkboxLink}>Terms of Service</Link>
                  {' '}&amp;{' '}
                  <Link to="/privacy" target="_blank" className={f.checkboxLink}>Privacy Policy</Link>.
                </span>
              </label>
              {errors.terms && <p className={f.errorMsg} id="su-terms-error"><AlertCircle size={11}/>{errors.terms}</p>}
            </div>

            {/* Submit */}
            <button type="submit" id="signup-submit-btn" className={f.submitBtn} disabled={loading}>
              {loading ? <span className={f.spinner} /> : null}
              {loading ? 'Creating account…' : `Create ${role === 'seller' ? 'Seller' : 'Buyer'} Account`}
            </button>

          </form>
        </div>
      )}
    </AuthLayout>
  );
}
