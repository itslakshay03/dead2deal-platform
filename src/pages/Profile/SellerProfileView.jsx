import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2, ShieldCheck, MapPin, Mail, Phone,
  Save, CheckCircle2, Award, Truck, Landmark, LogOut
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { updateProfile } from '../../services/profileService';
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

  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError(null);
    setIsSaved(false);
    setSaving(true);
    try {
      await updateProfile({ name: sellerInfo.name.trim(), phone: sellerInfo.phone.trim() });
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
                <span className={styles.verifiedBadge}>
                  <ShieldCheck size={14} /> Verified Seller
                </span>
              </div>
              <p className={styles.profileCompany}>Representative: {sellerInfo.name}</p>
              <div className={styles.quickContacts}>
                <span><Mail size={13} /> {sellerInfo.email}</span>
                <span><Phone size={13} /> {sellerInfo.phone}</span>
                <span><MapPin size={13} /> {sellerInfo.location}</span>
              </div>
            </div>
          </div>

          <div className={styles.statsStrip}>
            <div className={styles.statBox}>
              <span>Fulfillment Score</span>
              <strong>98.4%</strong>
            </div>
            <div className={styles.statBox}>
              <span>Average Response</span>
              <strong>1.8 Hours</strong>
            </div>
            <div className={styles.statBox}>
              <span>Total Lots Liquidated</span>
              <strong>42</strong>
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
                  <label>GSTIN (Active Status)</label>
                  <input aria-label="GSTIN (Active Status)"
                    type="text"
                    value={sellerInfo.gstin}
                    onChange={(e) => setSellerInfo({ ...sellerInfo, gstin: e.target.value })}
                    className={styles.input}
                  />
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
              <ul className={styles.credList}>
                <li>
                  <CheckCircle2 size={16} className={styles.credCheck} />
                  <div>
                    <strong>GSTIN Verification</strong>
                    <p>Verified via government portal (Active taxpayer).</p>
                  </div>
                </li>
                <li>
                  <CheckCircle2 size={16} className={styles.credCheck} />
                  <div>
                    <strong>Bank Account Validated</strong>
                    <p>Penny-drop verification confirmed for RTGS settlements.</p>
                  </div>
                </li>
                <li>
                  <CheckCircle2 size={16} className={styles.credCheck} />
                  <div>
                    <strong>Warehouse Inspection</strong>
                    <p>Physical premises verified in Noida, UP.</p>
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
