import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2, ShieldCheck, MapPin, Mail, Phone,
  Save, CheckCircle2, Award, Truck, Landmark, LogOut
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { updateProfile } from '../../services/profileService';
import { submitGstin, getMyCompany, saveCompany } from '../../services/companyService';
import { validateGstin } from '../../utils/gstin.js';
import styles from './Profile.module.css';

export default function SellerProfileView() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [signOutOpen, setSignOutOpen] = useState(false);
  const handleLogout = () => setSignOutOpen(true);
  const confirmSignOut = () => {
    setSignOutOpen(false);
    logout();
    navigate('/login');
  };

  // Only what the account holds: this form used to open with an invented GSTIN, PAN and name.
  const [sellerInfo, setSellerInfo] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    company: user?.company?.companyName || user?.company || '',
    category: user?.category || '',
    location: user?.company?.city || '',
    gstin: user?.company?.gstin || '',
    pan: '',
  });

  // Everything the profile claims has to come from the account. The page used to print a
  // "Verified Seller" badge, a 98.4% fulfilment score, 42 liquidated lots and ticked GSTIN,
  // penny-drop and warehouse inspections on a brand-new account with nothing verified - a false
  // compliance claim shown to buyers and to the client.
  const company = user?.companyDetails || (typeof user?.company === 'object' ? user.company : null);

  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [gstinError, setGstinError] = useState('');
  const [companyRow, setCompanyRow] = useState(company);

  // The company row is read on mount: the session's user carries a summary without the GSTIN,
  // so reading the number from there made a stored GSTIN look deleted.
  useEffect(() => {
    let cancelled = false;
    getMyCompany()
      .then((row) => {
        if (cancelled || !row) return;
        setCompanyRow(row);
        setSellerInfo((info) => ({
          ...info,
          gstin: row.gstin || '',
          pan: row.pan || '',
          warehouseAddress: row.warehouseAddress || '',
          company: row.companyName || info.company,
          location: row.city || info.location,
        }));
      })
      .catch(() => null);
    return () => { cancelled = true; };
  }, []);

  const gstin = String(companyRow?.gstin || '').trim();
  const gstinStatus = String(companyRow?.gstinStatus || '').toUpperCase();
  const gstinVerified = Boolean(gstin) && gstinStatus === 'VERIFIED';
  const kycVerified = Boolean(company?.isVerified);
  const verificationLabel = kycVerified ? 'KYC verified' : 'Not verified yet';

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError(null);
    setIsSaved(false);
    setGstinError('');

    // The GSTIN on this form used to be decoration: it was never sent anywhere, so any string
    // stayed on screen under "submitted, waiting for the platform to check it". The same format
    // and check-digit rule the settings page uses applies here, and a valid number goes through
    // the same verification path.
    const gstinTyped = String(sellerInfo.gstin || '').trim().toUpperCase();
    if (gstinTyped) {
      const check = validateGstin(gstinTyped);
      if (!check.valid) {
        setGstinError(check.reason || 'That GSTIN did not pass its checksum.');
        return;
      }
    }

    setSaving(true);
    try {
      await updateProfile({ name: sellerInfo.name.trim(), phone: sellerInfo.phone.trim() });
      // The PAN and the dispatch warehouse are company fields, and this form only ever sent the
      // name and phone: the values stayed on screen until a reload and were then gone, which read
      // as saved. They are sent now, and the company save only writes what it is given.
      const companyPayload = {};
      if (sellerInfo.pan !== undefined && sellerInfo.pan !== null) companyPayload.pan = String(sellerInfo.pan).trim();
      if (sellerInfo.warehouseAddress !== undefined && sellerInfo.warehouseAddress !== null) {
        companyPayload.warehouseAddress = String(sellerInfo.warehouseAddress).trim();
      }
      if (sellerInfo.company) companyPayload.companyName = String(sellerInfo.company).trim();
      if (Object.keys(companyPayload).length) {
        const saved = await saveCompany(companyPayload);
        if (saved) {
          setCompanyRow(saved);
          setSellerInfo((info) => ({
            ...info,
            pan: saved.pan || '',
            warehouseAddress: saved.warehouseAddress || '',
            company: saved.companyName || info.company,
          }));
        }
      }
      if (gstinTyped && gstinTyped !== String(companyRow?.gstin || '').toUpperCase()) {
        const submitted = await submitGstin({ gstin: gstinTyped, legalName: sellerInfo.name.trim() || undefined });
        if (submitted?.result && submitted.result.valid === false) {
          setGstinError(submitted.result.reason || 'That GSTIN could not be recorded.');
          setSaving(false);
          return;
        }
        const fresh = await getMyCompany().catch(() => null);
        if (fresh) {
          setCompanyRow(fresh);
          setSellerInfo((info) => ({ ...info, gstin: fresh.gstin || info.gstin }));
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

  return (
    <DashboardLayout>
      <div className={styles.sellerWrapper}>

        <div className={styles.sellerHeader}>
          <div className={styles.sellerHeadLeft}>
            <div className={styles.avatarWrap} style={{ background: user?.avatarColor || '#059669' }}>
              {user?.initials || 'RM'}
            </div>
            <div>
              <div className={styles.nameRow}>
                <h1 className={styles.profileName}>{sellerInfo.company}</h1>
                {kycVerified ? (
                  <span className={styles.verifiedBadge}>
                    <ShieldCheck size={14} /> Verified Seller
                  </span>
                ) : (
                  <span
                    className={styles.verifiedBadge}
                    style={{ background: '#f1f5f9', color: '#475569' }}
                    title="The platform has not verified this seller's documents yet."
                  >
                    <ShieldCheck size={14} /> Not verified yet
                  </span>
                )}
              </div>
              <p className={styles.profileCompany}>Representative: {sellerInfo.name}</p>
              <div className={styles.quickContacts}>
                <span><Mail size={13} /> {sellerInfo.email}</span>
                <span><Phone size={13} /> {sellerInfo.phone}</span>
                <span><MapPin size={13} /> {sellerInfo.location}</span>
              </div>
            </div>
          </div>

          {/* Only what the account actually holds: a GSTIN if the seller gave one, the
              platform's verification state, and the join date. */}
          <div className={styles.statsStrip}>
            <div className={styles.statBox}>
              <span>GSTIN</span>
              <strong style={{ fontSize: '0.9rem' }}>{gstin || 'Not provided'}</strong>
            </div>
            <div className={styles.statBox}>
              <span>Verification</span>
              <strong style={{ fontSize: '0.9rem' }}>{verificationLabel}</strong>
            </div>
            <div className={styles.statBox}>
              <span>Member since</span>
              <strong style={{ fontSize: '0.9rem' }}>{user?.memberSince || 'Not recorded'}</strong>
            </div>
          </div>
        </div>

        {isSaved && (
          <div className={styles.alertSuccess}>
            <CheckCircle2 size={18} />
            <span>Seller profile, warehouse dispatch yard, and payout details updated.</span>
          </div>
        )}

        <div className={styles.profileLayout}>
          {/* Main Form */}
          <div className={styles.formCol}>
            <form onSubmit={handleSave} className={styles.card}>
              <h3 className={styles.cardTitle}>Corporate &amp; Tax Registration</h3>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Company Legal Name</label>
                  <input aria-label="Company Legal Name"
                    type="text"
                    value={sellerInfo.company}
                    onChange={(e) => setSellerInfo({ ...sellerInfo, company: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Authorized Signatory</label>
                  <input aria-label="Authorized Signatory"
                    type="text"
                    value={sellerInfo.name}
                    onChange={(e) => setSellerInfo({ ...sellerInfo, name: e.target.value })}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="seller-gstin">GSTIN (Active Status)</label>
                  <input
                    id="seller-gstin"
                    aria-label="GSTIN (Active Status)"
                    type="text"
                    value={sellerInfo.gstin}
                    onChange={(e) => {
                      setSellerInfo({ ...sellerInfo, gstin: e.target.value.toUpperCase() });
                      if (gstinError) setGstinError('');
                    }}
                    className={styles.input}
                    aria-invalid={Boolean(gstinError)}
                    aria-describedby={gstinError ? 'seller-gstin-error' : undefined}
                    placeholder="27AABCU9603R1ZN"
                    maxLength={15}
                  />
                  {gstinError && (
                    <p id="seller-gstin-error" role="alert" style={{ color: '#b91c1c', fontSize: 12.5, margin: '4px 0 0' }}>
                      {gstinError}
                    </p>
                  )}
                </div>
                <div className={styles.formGroup}>
                  <label>PAN Number</label>
                  <input aria-label="PAN Number"
                    type="text"
                    value={sellerInfo.pan}
                    onChange={(e) => setSellerInfo({ ...sellerInfo, pan: e.target.value })}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Primary Dispatch Warehouse Yard (For Carrier Pickups)</label>
                <textarea
                  rows={2}
                  value={sellerInfo.warehouseAddress}
                  onChange={(e) => setSellerInfo({ ...sellerInfo, warehouseAddress: e.target.value })}
                  className={styles.input}
                />
              </div>

              <h3 className={styles.cardTitle} style={{ marginTop: '1.5rem' }}>
                Bank Payout Account (Escrow Settlements)
              </h3>
              {/* These fields had no storage behind them: typing into them and pressing save looked
                  like a saved bank account and was not. Payout details are collected by the
                  platform desk before the first settlement. */}
              <p style={{ fontSize: 13, color: '#475569', margin: '0 0 10px', lineHeight: 1.5 }}>
                Payout details are collected by the platform before your first settlement and are
                not stored on this form. Do not enter them here: nothing typed below is saved.
              </p>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Current Account Number</label>
                  <input aria-label="Current Account Number"
                    type="text"
                    value={sellerInfo.bankAccount}
                    onChange={(e) => setSellerInfo({ ...sellerInfo, bankAccount: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>IFSC Code</label>
                  <input aria-label="IFSC Code"
                    type="text"
                    value={sellerInfo.ifsc}
                    onChange={(e) => setSellerInfo({ ...sellerInfo, ifsc: e.target.value })}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Bank Name &amp; Branch</label>
                <input aria-label="Bank Name &amp; Branch"
                  type="text"
                  value={sellerInfo.bankName}
                  onChange={(e) => setSellerInfo({ ...sellerInfo, bankName: e.target.value })}
                  className={styles.input}
                />
              </div>

              {saveError && (
  <p role="alert" style={{ color: '#b91c1c', fontSize: 13, margin: '0 0 8px' }}>{saveError}</p>
)}
                <button type="submit" className={styles.saveBtn} disabled={saving} aria-busy={saving}>
                <Save size={16} /> Update Seller Credentials
              </button>
            </form>
          </div>

          {/* Right Trust Column */}
          <div className={styles.sideCol}>
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Seller Credibility Checklist</h3>
              {/* Each line states the account's real state. Nothing here is ticked by default:
                  a new seller with no GSTIN reads "Not provided yet", and the platform does not
                  run penny-drop or warehouse inspections, so it does not claim them. */}
              <ul className={styles.credList}>
                <li>
                  {gstinVerified
                    ? <CheckCircle2 size={16} className={styles.credCheck} />
                    : <ShieldCheck size={16} style={{ color: '#94a3b8', flexShrink: 0 }} />}
                  <div>
                    <strong>GSTIN</strong>
                    <p>
                      {gstinVerified
                        ? `${gstin} — checked by the platform.`
                        : gstin
                          ? gstinStatus === 'PENDING'
                            ? `${gstin} — submitted, waiting for the platform to check it.`
                            : gstinStatus === 'REJECTED' || gstinStatus === 'MISMATCH'
                              ? `${gstin} — the platform could not verify this number. Correct it below.`
                              : `${gstin} — recorded on this account.`
                          : 'No GSTIN on this account yet. Add it below and save; the platform checks the format and the check digit.'}
                    </p>
                  </div>
                </li>
                <li>
                  {kycVerified
                    ? <CheckCircle2 size={16} className={styles.credCheck} />
                    : <ShieldCheck size={16} style={{ color: '#94a3b8', flexShrink: 0 }} />}
                  <div>
                    <strong>Account verification</strong>
                    <p>
                      {kycVerified
                        ? 'Documents reviewed and approved by the platform.'
                        : 'Not reviewed yet. The platform approves accounts by hand.'}
                    </p>
                  </div>
                </li>
                <li>
                  <ShieldCheck size={16} style={{ color: '#94a3b8', flexShrink: 0 }} />
                  <div>
                    <strong>Bank account</strong>
                    <p>Not checked by the platform. Payouts are not automated yet.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className={styles.card} style={{ marginTop: '1.25rem' }}>
              <h3 className={styles.cardTitle}>Account &amp; Session</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-gray-500)', margin: '0 0 1rem', lineHeight: 1.4 }}>
                Currently authenticated as <strong>{sellerInfo.email}</strong>.
              </p>
              <button
                type="button"
                onClick={handleLogout}
                id="seller-logout-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '10px 16px',
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1.5px solid rgba(239, 68, 68, 0.25)',
                  borderRadius: 'var(--radius-lg)',
                  color: '#dc2626',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
              >
                <LogOut size={16} /> Sign Out of Seller Portal
              </button>
            </div>
          </div>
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
