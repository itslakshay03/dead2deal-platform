import React from 'react';
import styles from './admin.module.css';

/**
 * Loading placeholders for the admin desk.
 *
 * On the free hosting tier a screen can take a few seconds to answer, and an empty table with
 * only its filters showing reads as a broken page. A skeleton says "this is loading", so the
 * wait is legible instead of looking like nothing came back.
 */
function Bar({ width = '100%', height = 12 }) {
  return <span className={styles.skeletonBar} style={{ width, height }} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 6, columns = 6 }) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={styles.skeletonRow}>
          {Array.from({ length: columns }).map((__, c) => (
            <Bar key={c} width={c === 0 ? '18%' : c === columns - 1 ? '10%' : '14%'} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading" style={{ padding: '8px 0' }}>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={styles.skeletonRow}>
          <Bar width="28%" height={14} />
          <Bar width="16%" />
          <Bar width="12%" />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ cards = 3 }) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading">
      {Array.from({ length: cards }).map((_, c) => (
        <div key={c} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px', marginTop: 14 }}>
          <Bar width="34%" height={14} />
          <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
            <Bar width="100%" />
            <Bar width="82%" />
            <Bar width="64%" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default { TableSkeleton, ListSkeleton, CardsSkeleton };
