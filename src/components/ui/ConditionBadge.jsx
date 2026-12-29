import React from 'react';
import styles from './ConditionBadge.module.css';

/**
 * ConditionBadge — Seller-Declared Condition indicator
 * Always shows the "Seller-Declared" label to be transparent about
 * who is declaring the condition (not AI, not the platform).
 *
 * Condition values: 'New / Unused' | 'Open Box' | 'Used' | 'Refurbished'
 * No A/B/C/D grading. Ever.
 */

const conditionConfig = {
  'New / Unused': {
    className: 'condNew',
    dot: true,
  },
  'Open Box': {
    className: 'condOpenBox',
    dot: true,
  },
  'Used': {
    className: 'condUsed',
    dot: true,
  },
  'Refurbished': {
    className: 'condRefurb',
    dot: true,
  },
};

export default function ConditionBadge({
  condition,
  showLabel = true,   // whether to show "Seller-Declared" sub-label
  size = 'md',        // 'sm' | 'md' | 'lg'
  className = '',
}) {
  const config = conditionConfig[condition] || conditionConfig['Used'];

  return (
    <span
      className={`${styles.badge} ${styles[config.className]} ${styles[`size_${size}`]} ${className}`}
      title="Seller-Declared Condition — condition declared by the seller"
    >
      {config.dot && <span className={styles.dot} aria-hidden="true" />}
      <span className={styles.label}>{condition}</span>
      {showLabel && (
        <span className={styles.declaredLabel}>Seller-Declared</span>
      )}
    </span>
  );
}
