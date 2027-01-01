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
    // Typed fresh on each save. The saved values are shown as a summary above the fields, never
    // filled back in, so the full account number never reaches the page.
    payoutHolder: '',
    payoutAccount: '',
    payoutIfsc: '',
    payoutUpi: '',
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
  const [payoutError, setPayoutError] = useState('');
  // The saved account is summarised, never rendered back in full: a bank account number on screen
  // is a number in a screenshot, a shared screen and a browser history.
  const [payoutSaved, setPayoutSaved] = useState(false);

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

  // What the seller has on file, as much of it as is safe to print.
  const savedAccount = String(companyRow?.payoutAccountNumber || '');
  const maskedAccount = savedAccount ? `•••• ${savedAccount.slice(-4)}` : '';
  const savedHolder = String(companyRow?.payoutAccountHolder || '');
  const savedIfsc = String(companyRow?.payoutIfsc || '');
  const savedUpi = String(companyRow?.payoutUpiId || '');
  const hasPayoutAccount = Boolean(savedAccount && savedHolder && savedIfsc);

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

      // The settlement account. Filled fields are saved; all four empty means the seller is not
      // changing the account, so nothing is sent.
      const payout = {
        payoutAccountHolder: String(sellerInfo.payoutHolder || '').trim(),
        payoutAccountNumber: String(sellerInfo.payoutAccount || '').trim(),
        payoutIfsc: String(sellerInfo.payoutIfsc || '').trim().toUpperCase(),
        payoutUpiId: String(sellerInfo.payoutUpi || '').trim(),
      };
      const payoutTouched = Object.values(payout).some(Boolean);
      if (payoutTouched) {
        if (!payout.payoutAccountHolder) { setPayoutError('Enter the name on the bank account.'); setSaving(false); return; }
        if (!/^\d{9,18}$/.test(payout.payoutAccountNumber.replace(/[\s-]+/g, ''))) {
          setPayoutError('The account number must be 9 to 18 digits.');
          setSaving(false);
          return;
        }
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(payout.payoutIfsc)) {
          setPayoutError('The IFSC must be 11 characters: four letters, a zero, then six letters or digits.');
          setSaving(false);
          return;
        }
        if (payout.payoutUpiId && !/^[A-Za-z0-9._-]{2,256}@[A-Za-z]{2,64}$/.test(payout.payoutUpiId)) {
          setPayoutError('That UPI ID does not look right. It looks like name@bank.');
          setSaving(false);
          return;
        }
        Object.assign(companyPayload, payout);
      }
      setPayoutError('');
      if (Object.keys(companyPayload).length) {
        const saved = await saveCompany(companyPayload);
        if (saved) {
          setCompanyRow(saved);
          setSellerInfo((info) => ({
            ...info,
            pan: saved.pan || '',
            warehouseAddress: saved.warehouseAddress || '',
            company: saved.companyName || info.company,
            // The typed bank details are cleared and replaced by the masked summary.
            payoutHolder: '',
            payoutAccount: '',
            payoutIfsc: '',
            payoutUpi: '',
          }));
          if (payoutTouched) {
            setPayoutSaved(true);
            setTimeout(() => setPayoutSaved(false), 5000);
          }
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
              {/* The saved account is summarised here and the fields below start empty: a seller
                  changes the account by typing the new details, and the old number is never sent
                  back to the browser. */}
              {hasPayoutAccount ? (
                <div
                  style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '10px 12px', margin: '0 0 12px', fontSize: 13, color: '#065f46', lineHeight: 1.5 }}
                  role="status"
                >
                  <strong>Saved payout account</strong>
                  <div>
                    {savedHolder} · {maskedAccount} · IFSC {savedIfsc}
                    {savedUpi ? ` · UPI ${savedUpi}` : ''}
                  </div>
                  <div style={{ color: '#047857' }}>
                    Settlements go to this account. To change it, enter the new details below and save.
                  </div>
                </div>
              ) : (
                <p style={{ fontSize: 13, color: '#475569', margin: '0 0 12px', lineHeight: 1.5 }}>
                  Add the account your settlements should be paid into. The platform uses it before
                  the first payout; you can change it here at any time.
                </p>
              )}

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Account Holder Name</label>
                  <input aria-label="Account Holder Name"
                    type="text"
                    autoComplete="off"
                    placeholder={savedHolder || 'As printed on the bank account'}
                    value={sellerInfo.payoutHolder}
                    onChange={(e) => { setPayoutError(''); setSellerInfo({ ...sellerInfo, payoutHolder: e.target.value }); }}
                    className={styles.input}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Current Account Number</label>
                  <input aria-label="Current Account Number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={maskedAccount || '9 to 18 digits'}
                    value={sellerInfo.payoutAccount}
                    onChange={(e) => { setPayoutError(''); setSellerInfo({ ...sellerInfo, payoutAccount: e.target.value }); }}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>IFSC Code</label>
                  <input aria-label="IFSC Code"
                    type="text"
                    autoComplete="off"
                    placeholder={savedIfsc || 'HDFC0001234'}
                    value={sellerInfo.payoutIfsc}
                    onChange={(e) => { setPayoutError(''); setSellerInfo({ ...sellerInfo, payoutIfsc: e.target.value.toUpperCase() }); }}
                    className={styles.input}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>UPI ID (optional)</label>
                  <input aria-label="UPI ID (optional)"
                    type="text"
                    autoComplete="off"
                    placeholder={savedUpi || 'name@bank'}
                    value={sellerInfo.payoutUpi}
                    onChange={(e) => { setPayoutError(''); setSellerInfo({ ...sellerInfo, payoutUpi: e.target.value }); }}
                    className={styles.input}
                  />
                </div>
              </div>

              {payoutError && (
                <p role="alert" style={{ color: '#b91c1c', fontSize: 13, margin: '0 0 8px' }}>{payoutError}</p>
              )}
              {payoutSaved && (
                <p role="status" style={{ color: '#047857', fontSize: 13, margin: '0 0 8px', fontWeight: 600 }}>
                  Payout details saved. Settlements will be paid to the account ending {String(companyRow?.payoutAccountNumber || '').slice(-4)}.
                </p>
              )}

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
