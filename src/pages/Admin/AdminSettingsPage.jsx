import React, { useState } from 'react';
import { Settings, Shield, Bell, Lock, CheckCircle, Save, AlertCircle, RefreshCw } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { getAdminSettings, saveAdminSettings } from '../../data/adminData';
import styles from './admin.module.css';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(getAdminSettings);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSavedSuccess(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    saveAdminSettings(settings);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Platform &amp; Operational Settings</h1>
          <p className={styles.pageSubtitle}>
            Configure marketplace commission rates, escrow holding periods, verification thresholds, and admin security policies.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={handleSave}
          >
            <Save size={14} /> Save Changes
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div style={{
          padding: '12px 16px', background: '#ecfdf5', border: '1px solid #a7f3d0',
          borderRadius: 8, color: '#065f46', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8,
          marginBottom: 16
        }}>
          <CheckCircle size={16} />
          <span>Operational settings updated successfully. Changes applied to local platform state.</span>
        </div>
      )}

      {/* 1. Platform Settings */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Platform &amp; Commercial Parameters</h2>
            <p className={styles.cardSubtitle}>
              Core transactional parameters, escrow settlement terms, and fee structure
            </p>
          </div>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.detailGrid}>
            <div>
              <label className={styles.detailLabel}>Marketplace Name</label>
              <input
                type="text"
                value={settings.platformName}
                onChange={e => handleChange('platformName', e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13, marginTop: 4 }}
              />
            </div>
            <div>
              <label className={styles.detailLabel}>Operating Currency</label>
              <input
                type="text"
                value={settings.defaultCurrency}
                disabled
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: 13, marginTop: 4 }}
              />
            </div>
            <div>
              <label className={styles.detailLabel}>Platform Commission Fee (%)</label>
              <input
                type="number"
                step="0.1"
                value={settings.platformFeePercent}
                onChange={e => handleChange('platformFeePercent', Number(e.target.value))}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13, marginTop: 4 }}
              />
            </div>
            <div>
              <label className={styles.detailLabel}>Escrow Inspection Holding (Days)</label>
              <input
                type="number"
                value={settings.escrowHoldingDays}
                onChange={e => handleChange('escrowHoldingDays', Number(e.target.value))}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13, marginTop: 4 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Notification & Alert Thresholds */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Alert Triggers &amp; Notification Thresholds</h2>
            <p className={styles.cardSubtitle}>
              Configure real-time notifications for senior compliance and operations officers
            </p>
          </div>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a', display: 'block' }}>
                  High-Value RFQ Alert Threshold
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Trigger high-priority alert when an RFQ total requested value exceeds this amount.
                </span>
              </div>
              <div style={{ width: 160 }}>
                <input
                  type="number"
                  value={settings.highValueRfqAlertThreshold}
                  onChange={e => handleChange('highValueRfqAlertThreshold', Number(e.target.value))}
                  style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
              <div>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a', display: 'block' }}>
                  KYC Submission Alerts
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Send immediate operations push when a new corporate account uploads verification docs.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyNewKyc}
                onChange={e => handleChange('notifyNewKyc', e.target.checked)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
              <div>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a', display: 'block' }}>
                  Dispute &amp; Claim Escalations
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Notify dispute mediation team whenever a buyer flags a transit damage issue.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyNewDispute}
                onChange={e => handleChange('notifyNewDispute', e.target.checked)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Operational Policies */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Marketplace Compliance &amp; Operational Policies</h2>
            <p className={styles.cardSubtitle}>
              Rules governing entity verification, document checking, and listing lifecycles
            </p>
          </div>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.requireGstinVerification}
                onChange={e => handleChange('requireGstinVerification', e.target.checked)}
              />
              <span><strong>Mandatory GSTIN Verification:</strong> Sellers must verify GSTIN prior to listing industrial surplus.</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.autoDisputeLock}
                onChange={e => handleChange('autoDisputeLock', e.target.checked)}
              />
              <span><strong>Automated Escrow Hold:</strong> Instantly lock escrow disbursements upon dispute receipt inspection filing.</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.requireEwayBillTracking}
                onChange={e => handleChange('requireEwayBillTracking', e.target.checked)}
              />
              <span><strong>E-Way Bill Integration:</strong> Require e-way bill docket number for goods dispatch tracking over ₹50,000.</span>
            </label>
          </div>
        </div>
      </div>

      {/* 4. Admin Security (Prototype) */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Admin Access &amp; Audit Logs</h2>
            <p className={styles.cardSubtitle}>
              Security configurations for operations personnel
            </p>
          </div>
          <span className={`${styles.badge} ${styles.badgeSuccess}`}>Audit Logging Active</span>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', display: 'block' }}>
                  Two-Factor Authentication (2FA) for Admin Access
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Prototype simulation: Enforce OTP confirmation on admin portal login.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.twoFactorAuth}
                onChange={e => handleChange('twoFactorAuth', e.target.checked)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
              <div>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', display: 'block' }}>
                  Immutable Audit Trail Logging
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Record all KYC approvals, dispute settlements, and inventory delisting events.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.auditLoggingEnabled}
                onChange={e => handleChange('auditLoggingEnabled', e.target.checked)}
              />
            </div>
          </div>

          <div className={styles.disclaimerBox} style={{ marginTop: 14 }}>
            <AlertCircle size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <span>Prototype administrative controls. Backend security enforcement and SSO hooks will connect in future microservices phases.</span>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
