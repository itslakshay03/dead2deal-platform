import React from 'react';
import { X, FileText, ArrowRight, UserCheck, Clock, Shield } from 'lucide-react';
import styles from '../admin.module.css';

export default function RFQDetailModal({
  rfq,
  isOpen,
  onClose,
}) {
  if (!isOpen || !rfq) return null;

  return (
    <div className={styles.modalBackdrop} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalDialog} style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              backgroundColor: '#f0fdf4', color: '#059669',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <FileText size={20} />
            </div>
            <div>
              <h2 className={styles.modalTitle}>RFQ Negotiation Audit #{rfq.id}</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Status: {rfq.status || 'Active'} • Type: {rfq.type || 'RFQ'}
              </span>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* Parties involved */}
          <div className={styles.detailGrid} style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Initiating Buyer</span>
              <span className={styles.detailValue}>{rfq.buyerName || rfq.buyer?.name || 'Priya Sharma'}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>{rfq.buyerCompany || rfq.buyer?.company || 'BuildRight Infra Ltd.'}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Responding Seller</span>
              <span className={styles.detailValue}>{rfq.sellerName || rfq.seller?.name || 'Raj Mehta'}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>{rfq.sellerCompany || rfq.seller?.company || 'Kaveri Pump Systems Pvt. Ltd.'}</span>
            </div>
            <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
              <span className={styles.detailLabel}>Inventory Product</span>
              <span className={styles.detailValue}>{rfq.productTitle || rfq.product?.title || 'Industrial Surplus Lot'}</span>
            </div>
          </div>

          {/* Pricing & Commercials */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10,
            background: '#ffffff', border: '1px solid #e2e8f0', padding: 12, borderRadius: 8
          }}>
            <div>
              <span className={styles.detailLabel}>Quantity Requested</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', display: 'block', marginTop: 2 }}>
                {rfq.quantity || 1} Units
              </span>
            </div>
            <div>
              <span className={styles.detailLabel}>Buyer Target Price</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#0284c7', display: 'block', marginTop: 2 }}>
                ₹{((rfq.targetPrice || rfq.offerPrice || 1200000)).toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span className={styles.detailLabel}>Seller Counter Offer</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#059669', display: 'block', marginTop: 2 }}>
                ₹{((rfq.counterOfferPrice || rfq.currentOffer || rfq.offerPrice || 1250000)).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Negotiation Messages Preview */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
              Bilateral Negotiation Log
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ padding: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontWeight: 600, color: '#0284c7' }}>Buyer Note:</span>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>Submitted Initial Inquiry</span>
                </div>
                <p style={{ margin: 0, color: '#334155' }}>
                  {rfq.notes || rfq.buyerMessage || 'Inquiring for bulk delivery schedule with test certification included.'}
                </p>
              </div>
              {rfq.history && rfq.history.length > 0 && rfq.history.map((h, i) => (
                <div key={i} style={{ padding: 8, borderLeft: '3px solid #059669', background: '#ffffff', fontSize: 12 }}>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{h.sender || 'Party'}:</span> {h.message || h.text}
                </div>
              ))}
            </div>
          </div>

          <div className={styles.disclaimerBox}>
            <Shield size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <span>Admin Monitoring Mode: RFQ negotiations are strictly bilateral between verified buyers and sellers. Platform operations acts as neutral facilitator.</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={onClose}>
            Close Inspection
          </button>
        </div>
      </div>
    </div>
  );
}
