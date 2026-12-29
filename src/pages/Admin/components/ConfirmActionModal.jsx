import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import styles from '../admin.module.css';

export default function ConfirmActionModal({
  isOpen,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDanger = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div className={styles.modalBackdrop} onClick={onCancel} role="dialog" aria-modal="true">
      <div className={styles.modalDialog} style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={18} color={isDanger ? '#dc2626' : '#d97706'} />
            <h2 className={styles.modalTitle}>{title}</h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onCancel} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.5 }}>
            {message}
          </p>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${styles.btn} ${isDanger ? styles.btnDanger : styles.btnPrimary}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
