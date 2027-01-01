import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle, Clock, ShieldAlert, FileText, Send, Lock } from 'lucide-react';
import styles from '../admin.module.css';

export default function DisputeDetailModal({
  dispute,
  isOpen,
  onClose,
  onUpdateStatus,
  onAddNote,
}) {
  // The hooks sit above the early return: called after it, React saw a different hook order when
  // the modal opened and threw.
  const [newNote, setNewNote] = useState('');
  const [resolutionChoice, setResolutionChoice] = useState('Release Escrow to Seller');

  if (!isOpen || !dispute) return null;

  const handleAddNote = (e) => {
    e.preventDefault();
    if (newNote.trim()) {
      onAddNote(dispute.id, newNote.trim());
      setNewNote('');
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modalDialog} style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              backgroundColor: '#fef2f2', color: '#dc2626',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 className={styles.modalTitle}>Dispute Investigation #{dispute.id}</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Ref: {dispute.transactionId} • Amount: ₹{(dispute.amount / 100000).toFixed(2)} Lakhs
              </span>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          {/* Status & Priority Badge Bar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: '#f8fafc', padding: '10px 14px', borderRadius: 8, border: '1px solid #e2e8f0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Status:</span>
              <span className={`${styles.badge} ${
                dispute.status === 'Resolved' ? styles.badgeSuccess :
                dispute.status === 'Open' ? styles.badgeDanger :
                dispute.status === 'Under Review' ? styles.badgeWarning : styles.badgeNeutral
              }`}>
                {dispute.status}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Priority:</span>
              <span className={`${styles.badge} ${
                dispute.priority === 'High' ? styles.badgeDanger :
                dispute.priority === 'Medium' ? styles.badgeWarning : styles.badgeNeutral
              }`}>
                {dispute.priority} Priority
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#dc2626', fontSize: 12, fontWeight: 600 }}>
              <Lock size={13} />
              <span>{dispute.escrowLocked ? 'Escrow Locked' : 'Escrow Unlocked'}</span>
            </div>
          </div>

          {/* Parties involved */}
          <div className={styles.detailGrid} style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 14, borderRadius: 8 }}>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Disputing Buyer</span>
              <span className={styles.detailValue}>{dispute.buyer.name}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>{dispute.buyer.company}</span>
            </div>
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Fulfilling Seller</span>
              <span className={styles.detailValue}>{dispute.seller.name}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>{dispute.seller.company}</span>
            </div>
            <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
              <span className={styles.detailLabel}>Subject Product</span>
              <span className={styles.detailValue}>{dispute.product}</span>
            </div>
            <div className={styles.detailItem} style={{ gridColumn: '1 / -1' }}>
              <span className={styles.detailLabel}>Buyer Claimed Reason</span>
              <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 500 }}>{dispute.reason}</span>
            </div>
          </div>

          {/* Evidence Attachments */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
              Evidence &amp; Inspection Reports
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {dispute.evidence?.map((item, idx) => (
                <div key={idx} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 12px', background: '#f8fafc', border: '1px solid #e2e8f0',
                  borderRadius: 6, fontSize: 12.5
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={15} color="#475569" />
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{item.title}</span>
                  </div>
                  <span style={{ color: '#0284c7', fontSize: 11.5, fontFamily: 'monospace' }}>{item.filename}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Timeline */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
              Audit &amp; Communications Timeline
            </h3>
            <div className={styles.timeline}>
              {dispute.timeline?.map((event, idx) => (
                <div key={idx} className={styles.timelineItem}>
                  <div className={styles.timelineDot} />
                  <span className={styles.timelineDate}>{event.date} • {event.by}</span>
                  <span className={styles.timelineText}>{event.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Add Internal Note */}
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Add Internal Admin Note
            </label>
            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Log internal note, settlement terms, or phone conversation..."
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                style={{
                  flex: 1, padding: '7px 12px', borderRadius: 6, border: '1px solid #cbd5e1',
                  fontSize: 13, outline: 'none'
                }}
              />
              <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>
                <Send size={13} /> Add
              </button>
            </form>
          </div>

          <div className={styles.disclaimerBox}>
            <span>⚖️</span>
            <span>Admin Escrow Protocol: Dead2Deal acts as neutral custodian. Resolving releases the locked escrow sum based on bipartite agreement.</span>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
            Close
          </button>
          {dispute.status !== 'Under Review' && dispute.status !== 'Resolved' && (
            <button
              type="button"
              className={`${styles.btn} ${styles.btnOutline}`}
              onClick={() => onUpdateStatus(dispute.id, 'Under Review', 'Admin moved dispute to active mediation')}
            >
              Mark Under Review
            </button>
          )}
          {dispute.status !== 'Resolved' && (
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSuccess}`}
              onClick={() => onUpdateStatus(dispute.id, 'Resolved', 'Settlement reached with credit note and escrow release')}
            >
              <CheckCircle size={14} /> Resolve &amp; Settle
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
