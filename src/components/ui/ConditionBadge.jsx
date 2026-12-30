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

// The API sends the stored enum (NEW_UNUSED and friends); the badge speaks the buyer-facing label.
const CONDITION_LABELS = {
  NEW_UNUSED: 'New / Unused',
  OPEN_BOX: 'Open Box',
  USED: 'Used',
  REFURBISHED: 'Refurbished',
};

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
  const label = CONDITION_LABELS[condition] || condition;
  const config = conditionConfig[label] || conditionConfig['Used'];

  return (
    <span
      className={`${styles.badge} ${styles[config.className]} ${styles[`size_${size}`]} ${className}`}
      title="Seller-Declared Condition — condition declared by the seller"
    >
      {config.dot && <span className={styles.dot} aria-hidden="true" />}
      <span className={styles.label}>{label}</span>
      {showLabel && (
        <span className={styles.declaredLabel}>Seller-Declared</span>
      )}
    </span>
  );
}
