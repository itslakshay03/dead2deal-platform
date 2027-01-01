import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Landmark, Bell, Lock, Truck, ShieldCheck,
  Save, CheckCircle2, AlertCircle, Smartphone, Mail, LogOut
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import styles from './SellerSettingsPage.module.css';
import { getMyCompany, saveCompany, submitGstin } from '../../services/companyService';

export default function SellerSettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('payouts');

  const [signOutOpen, setSignOutOpen] = useState(false);
  const handleLogout = () => setSignOutOpen(true);
  const confirmSignOut = () => {
    setSignOutOpen(false);
    logout();
    navigate('/login');
  };

  // Form states
  // Nothing pre-filled: a bank account nobody entered must not look entered.
  const [bankSettings, setBankSettings] = useState({
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',
    beneficiaryName: '',
    bankName: '',
    payoutCycle: '',
  });

  const [company, setCompany] = useState(null);
  const [companyForm, setCompanyForm] = useState({ companyName: '', city: '', state: '', gstin: '', legalName: '' });
  const [verificationMsg, setVerificationMsg] = useState('');
  const [gstinError, setGstinError] = useState('');
  const [verificationBusy, setVerificationBusy] = useState(false);

  const loadCompany = useCallback(async () => {
    try {
      const row = await getMyCompany();
      setCompany(row);
      setCompanyForm((prev) => ({
        ...prev,
        companyName: row?.companyName || prev.companyName,
        city: row?.city || prev.city,
        state: row?.state || prev.state,
        gstin: row?.gstin || prev.gstin,
        legalName: row?.gstinLegalName || prev.legalName,
      }));
    } catch {
      // A missing company record is a normal state for a new account.
    }
  }, []);

  useEffect(() => { loadCompany(); }, [loadCompany]);

  const submitVerification = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setVerificationBusy(true);
    setVerificationMsg('');
    setGstinError('');
    // An empty field used to send a request the API refused, and the refusal landed next to the
    // button where nobody looked. Say it under the field and send nothing.
    if (!String(companyForm.gstin || '').trim()) {
      setGstinError('Enter your 15-character GSTIN, or leave this page if you are not registered for GST.');
      setVerificationBusy(false);
      return;
    }
    try {
      await saveCompany({ companyName: companyForm.companyName, city: companyForm.city, state: companyForm.state });
      const res = await submitGstin({ gstin: companyForm.gstin, legalName: companyForm.legalName });
      await loadCompany();
      if (!res?.result?.valid) {
        // The reason arrives with its own full stop; adding another printed "wrong..".
        const reason = String(res?.result?.reason || 'check the number').replace(/\.+$/, '');
        setGstinError(`That GSTIN did not pass its checksum: ${reason}.`);
      } else {
        setVerificationMsg(
          res.result.status === 'VERIFIED'
            ? 'Verified.'
            // The status paragraph below already says it is awaiting verification; setting the
            // same sentence here stacked two identical confirmations.
            : 'GSTIN submitted.'
        );
      }
    } catch (err) {
      setVerificationMsg(err?.message || 'The GSTIN could not be submitted.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const [notifications, setNotifications] = useState({
    emailRfqs: true,
    emailOffers: true,
    smsAlerts: true,
    whatsappUpdates: true,
    weeklyDigest: false,
  });

  const [security, setSecurity] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactorEnabled: true,
  });

  const [policies, setPolicies] = useState({
    inspectionWindow: '48 Hours',
    freightPreference: 'Ex-Works / Buyer Arranged',
    moqEnforcement: 'Strict MOQ Required',
  });


  return (
    <DashboardLayout>
      <div className={styles.wrapper}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Seller Account &amp; Operations Settings</h1>
            <p className={styles.subtitle}>
              Your company details, payout account on file, notification alerts, security and commercial policies.
            </p>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <ShieldCheck size={16} style={{ color: '#059669' }} />
            <h2 style={{ margin: 0, fontSize: 16, color: '#0f172a' }}>Business verification</h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: '#6b7280' }}>
            {company?.gstinStatus === 'VERIFIED'
              ? 'Your business is verified. Buyers see the verified badge on your listings and offers.'
              : company?.gstinStatus === 'PENDING'
                ? 'Format valid, awaiting verification. Your business shows as unverified until our team confirms the GSTIN against the GST portal.'
                : company?.gstinStatus === 'REJECTED' || company?.gstinStatus === 'MISMATCH'
                  ? 'Not verified. Correct the details below and submit again.'
                  : 'Add your GSTIN to get verified. A well-formed number is checked against the GST portal by our team before your business is marked verified.'}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#374151', fontWeight: 600 }}>
              Company name
              <input value={companyForm.companyName} onChange={(e) => setCompanyForm((f) => ({ ...f, companyName: e.target.value }))}
                style={{ padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, fontWeight: 400 }} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#374151', fontWeight: 600 }}>
              GSTIN
              <input value={companyForm.gstin} onChange={(e) => { setCompanyForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() })); if (gstinError) setGstinError(''); }}
                placeholder="27AABCU9603R1ZN" maxLength={15}
                aria-label="GSTIN"
                aria-invalid={Boolean(gstinError)}
                aria-describedby="gstin-field-error"
                style={{ padding: '9px 12px', border: `1px solid ${gstinError ? '#dc2626' : '#d1d5db'}`, borderRadius: 8, fontSize: 14, fontWeight: 400, fontFamily: 'monospace' }} />
              {/* The refusal belongs under the field it is about, not beside the submit button. */}
              {gstinError && (
                <span id="gstin-field-error" role="alert" style={{ fontSize: 12.5, fontWeight: 500, color: '#b91c1c', lineHeight: 1.4 }}>
                  {gstinError}
                </span>
              )}
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#374151', fontWeight: 600 }}>
              Legal name on the GST record
              <input value={companyForm.legalName} onChange={(e) => setCompanyForm((f) => ({ ...f, legalName: e.target.value }))}
                style={{ padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, fontWeight: 400 }} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#374151', fontWeight: 600 }}>
              City
              <input value={companyForm.city} onChange={(e) => setCompanyForm((f) => ({ ...f, city: e.target.value }))}
                style={{ padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, fontWeight: 400 }} />
            </label>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            <div>
              <button type="button" onClick={submitVerification} disabled={verificationBusy}
                style={{ background: '#047857', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 700, cursor: 'pointer' }}>
                {verificationBusy ? 'Submitting…' : 'Submit for verification'}
              </button>
            </div>
            {verificationMsg && (
              <p role="status" style={{ margin: 0, fontSize: 13, color: verificationMsg === 'Verified.' || verificationMsg === 'GSTIN submitted.' ? '#047857' : '#b91c1c' }}>
                {verificationMsg}
              </p>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'payouts' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('payouts')}
            type="button"
          >
            <Landmark size={16} /> Escrow Payouts &amp; Bank
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'notifications' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('notifications')}
            type="button"
          >
            <Bell size={16} /> Notification Alerts
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'security' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('security')}
            type="button"
          >
            <Lock size={16} /> Security &amp; Auth
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'policies' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('policies')}
            type="button"
          >
            <Truck size={16} /> Commercial Policies
          </button>
        </div>

        <div className={styles.contentCard}>
          {/* TAB 1: Payouts */}
          {activeTab === 'payouts' && (
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>Escrow Settlement Bank Account</h3>
              <p className={styles.sectionDesc}>
                All buyer escrow payments are transferred to the verified commercial bank account on file once delivery is confirmed. The platform team sets that account up and keeps it verified.
              </p>
              {/* These fields are read-only. A disabled input with no explanation reads as a bug,
                  so the reason sits above them. */}
              <p style={{ margin: '0 0 14px', padding: '10px 12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#475569' }}>
                These details are shown for reference and cannot be edited here: the account is
                verified against the business before it is used for payouts, so a change goes
                through the platform team. Write to them from the contact page to change it.
              </p>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Beneficiary Account Name</label>
                  <input disabled
                    type="text"
                    value={bankSettings.beneficiaryName}
                    onChange={(e) => setBankSettings({ ...bankSettings, beneficiaryName: e.target.value })}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>Bank Name &amp; Branch</label>
                  <input disabled
                    type="text"
                    value={bankSettings.bankName}
                    onChange={(e) => setBankSettings({ ...bankSettings, bankName: e.target.value })}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>Current Account Number</label>
                  <input disabled
                    type="text"
                    value={bankSettings.accountNumber}
                    onChange={(e) => setBankSettings({ ...bankSettings, accountNumber: e.target.value })}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>IFSC Code</label>
                  <input disabled
                    type="text"
                    value={bankSettings.ifsc}
                    onChange={(e) => setBankSettings({ ...bankSettings, ifsc: e.target.value })}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.infoBanner}>
                <ShieldCheck size={20} className={styles.infoIcon} />
                <div>
                  <strong>Not verified yet</strong>
                  <p>
                    Payout details are not verified. A penny-drop check against the seller's bank account
                    runs once an admin has the account details; until then this account cannot receive payouts.
                  </p>
                </div>
              </div>
              <p className={styles.sectionDesc} style={{ marginTop: '1rem', color: '#334155' }}>
                <strong>Payout accounts are set up and verified by the Dead2Deal platform team.</strong> The
                account your settlements are paid into is changed by them, not from this page, so the details
                above cannot be edited here. Ask your account contact to change them.
              </p>
            </div>
          )}

          {/* TAB 2: Notifications */}
          {activeTab === 'notifications' && (
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>Notification Alerts &amp; Channels</h3>
              <p className={styles.sectionDesc}>
                Ensure you never miss incoming RFQs, counter-offers, and delivery inspection milestones.
              </p>

              <div className={styles.toggleList}>
                <label className={styles.toggleItem}>
                  <div>
                    <strong>Email Alerts for New RFQs &amp; Enquiries</strong>
                    <p>Instant notification when an enterprise buyer submits a quotation request.</p>
                  </div>
                  <input disabled
                    type="checkbox"
                    checked={notifications.emailRfqs}
                    onChange={(e) => setNotifications({ ...notifications, emailRfqs: e.target.checked })}
                    className={styles.checkbox}
                  />
                </label>

                <label className={styles.toggleItem}>
                  <div>
                    <strong>Deal Offer Acceptance &amp; Counters</strong>
                    <p>Receive notifications when buyers counter or approve your commercial terms.</p>
                  </div>
                  <input disabled
                    type="checkbox"
                    checked={notifications.emailOffers}
                    onChange={(e) => setNotifications({ ...notifications, emailOffers: e.target.checked })}
                    className={styles.checkbox}
                  />
                </label>

                <label className={styles.toggleItem}>
                  <div>
                    <strong>WhatsApp High-Priority Deal Alerts</strong>
                    <p>Receive WhatsApp message notifications on +91 98765 43210 for urgent updates.</p>
                  </div>
                  <input disabled
                    type="checkbox"
                    checked={notifications.whatsappUpdates}
                    onChange={(e) => setNotifications({ ...notifications, whatsappUpdates: e.target.checked })}
                    className={styles.checkbox}
                  />
                </label>

                <label className={styles.toggleItem}>
                  <div>
                    <strong>SMS Delivery &amp; Escrow Release OTPs</strong>
                    <p>Standard carrier tracking updates and delivery verification alerts.</p>
                  </div>
                  <input disabled
                    type="checkbox"
                    checked={notifications.smsAlerts}
                    onChange={(e) => setNotifications({ ...notifications, smsAlerts: e.target.checked })}
                    className={styles.checkbox}
                  />
                </label>
              </div>
              <p className={styles.sectionDesc} style={{ marginTop: '1rem', color: '#334155' }}>
                <strong>These are set by the Dead2Deal platform team for every seller.</strong> They are not
                editable from this page yet; ask your account contact if you need a different arrangement.
              </p>
            </div>
          )}

          {/* TAB 3: Security */}
          {activeTab === 'security' && (
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>Security &amp; Corporate Access</h3>
              <p className={styles.sectionDesc}>
                Manage your credentials and two-factor authentication safeguards.
              </p>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Current Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={security.currentPassword}
                    onChange={(e) => setSecurity({ ...security, currentPassword: e.target.value })}
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>New Password</label>
                  <input
                    type="password"
                    placeholder="Min 8 characters"
                    value={security.newPassword}
                    onChange={(e) => setSecurity({ ...security, newPassword: e.target.value })}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.twoFactorBox}>
                <ShieldCheck size={24} className={styles.twoFactorIcon} />
                <div className={styles.twoFactorText}>
                  <strong>Two-Factor Authentication (2FA) is Active</strong>
                  <p>SMS and email verification codes are required during login and escrow payout modifications.</p>
                </div>
              </div>

              <button type="submit" className={styles.saveBtn}>
                <Save size={16} /> Update Security Settings
              </button>

              <div style={{ marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-gray-200)' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-navy-900)', margin: '0 0 0.5rem' }}>Active Sessions &amp; Sign Out</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-gray-500)', margin: '0 0 1rem' }}>
                  Terminate your authenticated session on this browser or log out across corporate devices.
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  id="settings-logout-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 20px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1.5px solid rgba(239, 68, 68, 0.25)',
                    borderRadius: 'var(--radius-lg)',
                    color: '#dc2626',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={16} /> Sign Out of All Sessions
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: Policies */}
          {activeTab === 'policies' && (
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>Standard Deal &amp; Liquidation Policies</h3>
              <p className={styles.sectionDesc}>
                Default commercial assumptions applied to your listings and RFQ templates.
              </p>

              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Buyer Inspection Duration</label>
                  <select disabled
                    value={policies.inspectionWindow}
                    onChange={(e) => setPolicies({ ...policies, inspectionWindow: e.target.value })}
                    className={styles.input}
                  >
                    <option>48 Hours (Standard)</option>
                    <option>72 Hours</option>
                    <option>Pre-Dispatch Physical Yard Inspection Only</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Default Freight Arrangement</label>
                  <select disabled
                    value={policies.freightPreference}
                    onChange={(e) => setPolicies({ ...policies, freightPreference: e.target.value })}
                    className={styles.input}
                  >
                    <option>Ex-Works (Buyer Arranges Vehicle)</option>
                    <option>FOR Destination (Seller Facilitates Carrier)</option>
                    <option>Dead2Deal Logistics Desk</option>
                  </select>
                </div>
              </div>
              <p className={styles.sectionDesc} style={{ marginTop: '1rem', color: '#334155' }}>
                <strong>These are set by the Dead2Deal platform team for every seller.</strong> They are not
                editable from this page yet; ask your account contact if you need a different arrangement.
              </p>
            </div>
          )}
        </div>
      </div>
          <ConfirmDialog
        open={signOutOpen}
        title="Sign out of Dead2Deal?"
        description="You will need to sign in again to manage your listings, offers and orders."
        confirmLabel="Sign out"
        onConfirm={confirmSignOut}
        onCancel={() => setSignOutOpen(false)}
      />
    </DashboardLayout>

  );
}
