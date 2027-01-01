import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Mail, Phone, ShieldCheck,
  CheckCircle2, ChevronRight, Save,
  LogOut, Bell
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { useAuth } from '../../context/AuthContext';
import { updateProfile } from '../../services/profileService';
import { submitGstin, saveCompany, getMyCompany } from '../../services/companyService';
import { validateGstin } from '../../utils/gstin.js';
import styles from './Profile.module.css';

export default function BuyerProfileView() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Only what the account actually holds. This form used to open with an invented GSTIN, PAN,
  // company and two delivery addresses belonging to nobody.
  const [companyInfo, setCompanyInfo] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    company: user?.company?.companyName || user?.company || '',
    category: user?.category || '',
    gstin: user?.company?.gstin || '',
    pan: '',
  });

  const [preferences, setPreferences] = useState({
    emailRfqs: true,
    smsDispatch: true,
    categoryAlerts: true,
    weeklyDigest: false,
  });

  // Delivery addresses are given when an offer is accepted; the platform stores them on the
  // order, not on the account.
  const [addresses] = useState([]);

  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [gstinError, setGstinError] = useState('');

  // Where the business is, as given at sign-up. The header used to print "Mumbai, Maharashtra"
  // for every account, including ones that had given a different city or none at all.
  const [place, setPlace] = useState({ city: '', state: '', busy: false, error: '', notice: '' });

  // The city given at sign-up is on the company record; the profile has to show it, and let the
  // person correct it, or the field they filled in looks lost.
  useEffect(() => {
    let cancelled = false;
    getMyCompany()
      .then((row) => {
        if (cancelled || !row) return;
        setPlace((p) => ({ ...p, city: row.city || '', state: row.state || '' }));
      })
      .catch(() => null);
    return () => { cancelled = true; };
  }, []);

  const accountLocation = [place.city, place.state].filter(Boolean).join(', ');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError(null);
    setIsSaved(false);
    setGstinError('');

    // The GSTIN on this form was decoration: it was never sent anywhere. The same format and
    // check-digit rule the seller settings page uses applies here, and a valid number goes
    // through the same verification path.
    const gstinTyped = String(companyInfo.gstin || '').trim().toUpperCase();
    if (gstinTyped) {
      const check = validateGstin(gstinTyped);
      if (!check.valid) {
        setGstinError(check.reason || 'That GSTIN did not pass its checksum.');
        return;
      }
    }

    setSaving(true);
    try {
      await updateProfile({ name: companyInfo.name.trim(), phone: companyInfo.phone.trim() });
      if (gstinTyped && gstinTyped !== String(user?.company?.gstin || '').toUpperCase()) {
        const submitted = await submitGstin({ gstin: gstinTyped, legalName: companyInfo.company.trim() || undefined });
        if (submitted?.result && submitted.result.valid === false) {
          setGstinError(submitted.result.reason || 'That GSTIN could not be recorded.');
          setSaving(false);
          return;
        }
      }
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3500);
    } catch (err) {
      setSaveError(err?.message || 'Your details could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const savePlace = async (e) => {
    e.preventDefault();
    setPlace((p) => ({ ...p, busy: true, error: '', notice: '' }));
    try {
      await saveCompany({ city: place.city.trim(), state: place.state.trim() });
      setPlace((p) => ({ ...p, busy: false, notice: 'Location saved.' }));
    } catch (err) {
      setPlace((p) => ({ ...p, busy: false, error: err?.message || 'The location could not be saved.' }));
    }
  };

  return (
    <div className={styles.page}>
      <PublicNavbar />

      <main className={styles.main}>
        <div className={styles.container}>

          {/* Breadcrumbs */}
          <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <span className={styles.breadcrumbCurrent}>Buyer Corporate Profile</span>
          </nav>

          <div className={styles.profileHeader}>
            <div className={styles.avatarWrap} style={{ background: user?.avatarColor || '#0284c7' }}>
              {user?.initials || 'PS'}
            </div>
            <div className={styles.profileHeadInfo}>
              <div className={styles.nameRow}>
                <h1 className={styles.profileName}>{companyInfo.name}</h1>
                <span className={styles.verifiedBadge}>
                  <ShieldCheck size={14} /> Verified Buyer
                </span>
              </div>
              <p className={styles.profileCompany}>{companyInfo.company}</p>
              <div className={styles.quickContacts}>
                <span><Mail size={13} /> {companyInfo.email}</span>
                <span><Phone size={13} /> {companyInfo.phone}</span>
                {accountLocation && <span><MapPin size={13} /> {accountLocation}</span>}
              </div>
            </div>

            {/* Logout Action */}
            <div style={{ marginLeft: 'auto', alignSelf: 'center' }}>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  color: '#dc2626',
                  borderRadius: '8px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                id="buyer-logout-btn"
              >
                <LogOut size={15} /> Log Out
              </button>
            </div>
          </div>

          {isSaved && (
            <div className={styles.alertSuccess}>
              <CheckCircle2 size={18} />
              <span>Company profile and procurement details updated successfully.</span>
            </div>
          )}

          <div className={styles.profileLayout}>

            {/* Left: Company & Contact Form */}
            <div className={styles.formCol}>
              <form onSubmit={handleSave} className={styles.card}>
                <h3 className={styles.cardTitle}>Personal &amp; Company Information</h3>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Authorized Representative Name</label>
                    <input aria-label="Authorized Representative Name"
                      type="text"
                      value={companyInfo.name}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, name: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Enterprise Entity Name</label>
                    <input aria-label="Enterprise Entity Name"
                      type="text"
                      value={companyInfo.company}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, company: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Work Email (for Invoices &amp; RFQs)</label>
                    <input aria-label="Work Email (for Invoices &amp; RFQs)"
                      type="email"
                      value={companyInfo.email}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Mobile Number (for Dispatch OTP)</label>
                    <input aria-label="Mobile Number (for Dispatch OTP)"
                      type="tel"
                      value={companyInfo.phone}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, phone: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label htmlFor="buyer-gstin">Corporate GSTIN</label>
                    <input id="buyer-gstin" aria-label="Corporate GSTIN"
                      type="text"
                      value={companyInfo.gstin}
                      onChange={(e) => {
                        setCompanyInfo({ ...companyInfo, gstin: e.target.value.toUpperCase() });
                        if (gstinError) setGstinError('');
                      }}
                      className={styles.input}
                      aria-invalid={Boolean(gstinError)}
                      aria-describedby={gstinError ? 'buyer-gstin-error' : undefined}
                      placeholder="27AABCU9603R1ZN"
                      maxLength={15}
                    />
                    {gstinError && (
                      <p id="buyer-gstin-error" role="alert" style={{ color: '#b91c1c', fontSize: 12.5, margin: '4px 0 0' }}>
                        {gstinError}
                      </p>
                    )}
                  </div>
                  <div className={styles.formGroup}>
                    <label>Permanent Account Number (PAN)</label>
                    <input aria-label="Permanent Account Number (PAN)"
                      type="text"
                      value={companyInfo.pan}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, pan: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label htmlFor="buyer-city">City</label>
                    <input
                      id="buyer-city"
                      type="text"
                      value={place.city}
                      onChange={(e) => setPlace((p) => ({ ...p, city: e.target.value }))}
                      className={styles.input}
                      placeholder="The city you gave at sign-up"
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label htmlFor="buyer-state">State</label>
                    <input
                      id="buyer-state"
                      type="text"
                      value={place.state}
                      onChange={(e) => setPlace((p) => ({ ...p, state: e.target.value }))}
                      className={styles.input}
                    />
                  </div>
                </div>
                {place.error && <p role="alert" style={{ color: '#b91c1c', fontSize: 12.5, margin: '0 0 8px' }}>{place.error}</p>}
                {place.notice && <p style={{ color: '#047857', fontSize: 12.5, margin: '0 0 8px' }}>{place.notice}</p>}
                <button type="button" onClick={savePlace} disabled={place.busy} style={{ marginBottom: 12, padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
                  {place.busy ? 'Saving…' : 'Save location'}
                </button>

                <div className={styles.formGroup}>
                  <label>Primary Procurement Industry</label>
                  <input aria-label="Primary Procurement Industry"
                    type="text"
                    value={companyInfo.category}
                    onChange={(e) => setCompanyInfo({ ...companyInfo, category: e.target.value })}
                    className={styles.input}
                  />
                </div>

                {saveError && (
  <p role="alert" style={{ color: '#b91c1c', fontSize: 13, margin: '0 0 8px' }}>{saveError}</p>
)}
                <button type="submit" className={styles.saveBtn} disabled={saving} aria-busy={saving}>
                  <Save size={16} /> Save Profile Changes
                </button>
              </form>

              {/* Account Preferences Card */}
              <div className={styles.card} style={{ marginTop: '1.5rem' }}>
                <h3 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bell size={18} color="#059669" /> Account Preferences &amp; Procurement Alerts
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={preferences.emailRfqs}
                      onChange={(e) => setPreferences({ ...preferences, emailRfqs: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#059669' }}
                    />
                    <span>Notify immediately via email when sellers reply or counter-offer to RFQs</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={preferences.smsDispatch}
                      onChange={(e) => setPreferences({ ...preferences, smsDispatch: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#059669' }}
                    />
                    <span>SMS &amp; WhatsApp dispatch tracking alerts for active freight orders</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={preferences.categoryAlerts}
                      onChange={(e) => setPreferences({ ...preferences, categoryAlerts: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#059669' }}
                    />
                    <span>Alert me when verified new surplus lots are listed in my procurement categories</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right: Delivery Addresses */}
            <div className={styles.sideCol}>
              <div className={styles.card}>
                <div className={styles.cardHeaderFlex}>
                  <h3 className={styles.cardTitle}>Saved Delivery Consignee Addresses</h3>
                </div>

                <div className={styles.addressList}>
                  {addresses.map((addr) => (
                    <div key={addr.id} className={styles.addressCard}>
                      <div className={styles.addrTop}>
                        <strong>{addr.title}</strong>
                        {addr.isDefault && <span className={styles.defaultPill}>Primary</span>}
                      </div>
                      <p className={styles.addrLine}>{addr.line1}</p>
                      <p className={styles.addrCity}>
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <div className={styles.addrContact}>
                        <span>Contact: {addr.contactPerson} ({addr.contactPhone})</span>
                      </div>
                    </div>
                  ))}
                </div>
                {addresses.length === 0 && (
                  <p className={styles.addrLine}>No saved addresses. You enter the delivery address when you accept an offer.</p>
                )}
              </div>
            </div>

          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
