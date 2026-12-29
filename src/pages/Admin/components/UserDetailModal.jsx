import React from 'react';
import { X, User, Building, Mail, Phone, MapPin, Shield, Calendar, Package, ShoppingBag, FileText } from 'lucide-react';
import styles from '../admin.module.css';

export default function UserDetailModal({
  user,
  isOpen,
  onClose,
  onToggleStatus,
}) {
  if (!isOpen || !user) return null;

  const isSuspended = user.accountStatus === 'Suspended';

  return (
    <div className={styles.modalBackdrop} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalDialog} style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 8,
              backgroundColor: user.avatarColor || '#0f172a',
              color: '#ffffff', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontWeight: 700, fontSize: 14
            }}>
              {user.initials}
            </div>
            <div>
              <h2 className={styles.modalTitle}>{user.name}</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>{user.company} • ID: {user.id}</span>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* Status Bar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: '#f8fafc', padding: '10px 14px', borderRadius: 8, border: '1px solid #e2e8f0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Role:</span>
              <span className={`${styles.badge} ${user.role === 'seller' ? styles.badgeSuccess : (user.role === 'buyer' ? styles.badgeInfo : styles.badgeNeutral)}`}>
                {user.role.toUpperCase()}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>KYC:</span>
              <span className={`${styles.badge} ${user.kycStatus === 'Verified' ? styles.badgeSuccess : (user.kycStatus === 'Rejected' ? styles.badgeDanger : styles.badgeWarning)}`}>
                {user.kycStatus}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Account:</span>
              <span className={`${styles.badge} ${user.accountStatus === 'Active' ? styles.badgeSuccess : (user.accountStatus === 'Suspended' ? styles.badgeDanger : styles.badgeWarning)}`}>
                {user.accountStatus}
              </span>
            </div>
          </div>

          {/* User & Company Information */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 10, letterSpacing: '0.04em' }}>
              Entity &amp; Compliance Details
            </h3>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Business Type</span>
                <span className={styles.detailValue}>{user.businessType || 'Enterprise'}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>GSTIN</span>
                <span className={styles.detailValue} style={{ fontFamily: 'monospace' }}>{user.gstin || 'N/A'}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>PAN</span>
                <span className={styles.detailValue} style={{ fontFamily: 'monospace' }}>{user.pan || 'N/A'}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Category Specialization</span>
                <span className={styles.detailValue}>{user.category}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Email</span>
                <span className={styles.detailValue}>{user.email}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Phone</span>
                <span className={styles.detailValue}>{user.phone}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Location</span>
                <span className={styles.detailValue}>{user.location}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Joined Platform</span>
                <span className={styles.detailValue}>{user.joinedDate}</span>
              </div>
            </div>
          </div>

          {/* Platform Activity Stats */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 10, letterSpacing: '0.04em' }}>
              Platform Activity Summary
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Listings</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{user.listingsCount || 0}</span>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>RFQs</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{user.rfqCount || 0}</span>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>Orders</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{user.activeOrdersCount || 0}</span>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>GMV Value</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#059669', lineHeight: '28px' }}>
                  ₹{(user.totalTransactionValue / 100000).toFixed(1)}L
                </span>
              </div>
            </div>
          </div>

          <div className={styles.disclaimerBox}>
            <span>🛡️</span>
            <span>Admin privileges: Suspending an account will immediately restrict active trading, new listing creation, and commercial offers.</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Close
          </button>
          {user.role !== 'admin' && (
            <button
              type="button"
              className={`${styles.btn} ${isSuspended ? styles.btnSuccess : styles.btnDanger}`}
              onClick={() => onToggleStatus(user)}
            >
              {isSuspended ? 'Activate Account' : 'Suspend Account'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
