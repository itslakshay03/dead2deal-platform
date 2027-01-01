import React, { useState } from 'react';
import { X, CheckCircle, XCircle, FileText, AlertCircle, Building2, Shield } from 'lucide-react';
import styles from '../admin.module.css';

export default function KYCReviewModal({
  kyc,
  isOpen,
  onClose,
  onApprove,
  onReject,
}) {
  const [notes, setNotes] = useState(kyc?.adminNotes || '');
  const [checklist, setChecklist] = useState(kyc?.checklist || {
    gstinFormatValid: true,
    legalNameMatchesPan: true,
    activeTaxpayerOnPortal: true,
    addressProofMatchesGst: true,
    bankAccountMatchesLegalName: true,
  });

  if (!isOpen || !kyc) return null;

  const handleCheckToggle = (key) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalDialog} style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              backgroundColor: '#ecfdf5', color: '#059669',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Shield size={20} />
            </div>
            <div>
              <h2 className={styles.modalTitle}>KYC Document Verification</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>{kyc.companyName} • Application #{kyc.id}</span>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* Company & Entity Summary */}
          <div className={styles.detailGrid} style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Authorized Person</span>
              <span className={styles.detailValue}>{kyc.userName} ({kyc.phone})</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Business Type</span>
              <span className={styles.detailValue}>{kyc.businessType}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>GSTIN (Verified against master)</span>
              <span className={styles.detailValue} style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>{kyc.gstin}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Entity PAN</span>
              <span className={styles.detailValue} style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>{kyc.pan}</span>
            </div>
            <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
              <span className={styles.detailLabel}>Registered Tax Address</span>
              <span className={styles.detailValue}>{kyc.registeredAddress}</span>
            </div>
          </div>

          {/* Submitted Document Placeholders */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
              Submitted Verification Documents
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {kyc.documents.map((doc, idx) => (
                <div key={idx} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 12px', background: '#ffffff', border: '1px solid #e2e8f0',
                  borderRadius: 6, fontSize: 13
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={16} color="#64748b" />
                    <div>
                      <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{doc.type}</span>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>{doc.filename}</span>
                    </div>
                  </div>
                  <span className={`${styles.badge} ${doc.status === 'Verified' ? styles.badgeSuccess : (doc.status === 'Rejected' ? styles.badgeDanger : styles.badgeInfo)}`}>
                    {doc.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Verification Checklist */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
              Compliance Verification Checklist
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#ffffff', border: '1px solid #e2e8f0', padding: 12, borderRadius: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checklist.gstinFormatValid}
                  onChange={() => handleCheckToggle('gstinFormatValid')}
                />
                <span>GSTIN format valid (2-digit state code + 10-digit PAN + entity + check digit)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checklist.legalNameMatchesPan}
                  onChange={() => handleCheckToggle('legalNameMatchesPan')}
                />
                <span>Legal business name strictly matches income tax PAN database</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checklist.activeTaxpayerOnPortal}
                  onChange={() => handleCheckToggle('activeTaxpayerOnPortal')}
                />
                <span>Active taxpayer status confirmed on GST portal (no cancellation flags)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checklist.addressProofMatchesGst}
                  onChange={() => handleCheckToggle('addressProofMatchesGst')}
                />
                <span>Principal place of business address matches GST REG-06 certificate</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checklist.bankAccountMatchesLegalName}
                  onChange={() => handleCheckToggle('bankAccountMatchesLegalName')}
                />
                <span>Escrow settlement bank account confirmed with authorized entity name</span>
              </label>
            </div>
          </div>

          {/* Admin Notes */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Internal Compliance Notes &amp; Observations
            </label>
            <textarea
              style={{
                width: '100%', minHeight: 60, padding: 8, borderRadius: 6,
                border: '1px solid #cbd5e1', fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box'
              }}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Record audit reason, observations, or required follow-ups..."
            />
          </div>

          <div className={styles.disclaimerBox}>
            <AlertCircle size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <span>Prototype KYC verification review. Real GSTIN and PAN document APIs will be integrated in future phases.</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnDanger}`}
            onClick={() => onReject(kyc.id, notes)}
          >
            <XCircle size={14} /> Reject Application
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSuccess}`}
            onClick={() => onApprove(kyc.id, notes)}
          >
            <CheckCircle size={14} /> Approve &amp; Verify Entity
          </button>
        </div>
      </div>
    </div>
  );
}
