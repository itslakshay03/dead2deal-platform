import React from 'react';
import { X, ShoppingBag, ShieldCheck, Truck, CheckCircle, AlertCircle, DollarSign } from 'lucide-react';
import styles from '../admin.module.css';

export default function OrderEscrowModal({
  order,
  isOpen,
  onClose,
  onReleasePayout,
}) {
  if (!isOpen || !order) return null;

  const totalAmount = order.pricing?.total || order.totalPrice || order.dealValue || 1875000;
  const isEscrowSecured = order.escrowStatus === 'Escrow Secured' || order.status === 'In Transit' || order.status === 'Delivered';
  const isCompleted = order.escrowStatus === 'Payout Released' || order.status === 'Completed';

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
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className={styles.modalTitle}>Escrow Transaction Audit #{order.id}</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Fulfillment: {order.status} • Escrow: {order.escrowStatus || 'Secured'}
              </span>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* Parties & Logistics */}
          <div className={styles.detailGrid} style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Purchasing Buyer</span>
              <span className={styles.detailValue}>{order.buyer?.name || 'Priya Sharma'}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>{order.buyer?.company || 'BuildRight Infra Ltd.'}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Fulfilling Seller</span>
              <span className={styles.detailValue}>{order.seller?.name || 'Raj Mehta'}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>{order.seller?.company || 'Kaveri Pump Systems Pvt. Ltd.'}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Logistics Carrier</span>
              <span className={styles.detailValue}>{order.tracking?.carrier || 'TCI Freight'}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>LR / Docket Number</span>
              <span className={styles.detailValue} style={{ fontFamily: 'monospace' }}>
                {order.tracking?.trackingNumber || 'TCI-881203IN'}
              </span>
            </div>
          </div>

          {/* Purchased Line Items */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
              Procured Line Items
            </h3>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
              {(order.items || [
                { title: 'Industrial Pump (Surplus)', quantity: 15, unitPrice: 125000, totalPrice: 1875000 }
              ]).map((item, idx) => (
                <div key={idx} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 14px', borderBottom: '1px solid #f1f5f9', fontSize: 13
                }}>
                  <div>
                    <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{item.title}</span>
                    <span style={{ fontSize: 11, color: '#64748b' }}>Qty: {item.quantity} units @ ₹{(item.unitPrice || 0).toLocaleString('en-IN')}/unit</span>
                  </div>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>
                    ₹{(item.totalPrice || totalAmount).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing breakdown */}
          <div style={{
            background: '#ffffff', border: '1px solid #e2e8f0', padding: 14, borderRadius: 8,
            display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
              <span>Subtotal:</span>
              <span>₹{(totalAmount * 0.84).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
              <span>GST (18% IGST):</span>
              <span>₹{(totalAmount * 0.15).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
              <span>Freight &amp; Transit Insurance:</span>
              <span>₹{(totalAmount * 0.01).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, color: '#0f172a', borderTop: '1px solid #e2e8f0', paddingTop: 6 }}>
              <span>Total Escrow Deposit:</span>
              <span style={{ color: '#059669' }}>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className={styles.disclaimerBox}>
            <AlertCircle size={15} color="#64748b" style={{ flexShrink: 0 }} />
            <span>Prototype transaction data. Real escrow custody and NEFT/RTGS settlement integrations will be wired in Phase 18+.</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Close
          </button>
          {!isCompleted && (
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSuccess}`}
              onClick={() => onReleasePayout(order.id)}
            >
              <CheckCircle size={14} /> Release Payout to Seller
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
