import React from 'react';
import styles from './ProductCardSkeleton.module.css';

/**
 * The shape of a listing card while the real ones load: same image block, same three text
 * rows, same footer buttons. It holds the layout so the grid does not jump when the data
 * lands, and it says nothing about goods nobody has loaded yet.
 */
export default function ProductCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={`${styles.block} ${styles.image}`} />
      <div className={styles.body}>
        <div className={`${styles.block} ${styles.line}`} style={{ width: '42%' }} />
        <div className={`${styles.block} ${styles.line} ${styles.title}`} />
        <div className={`${styles.block} ${styles.line}`} style={{ width: '64%' }} />
        <div className={`${styles.block} ${styles.price}`} />
      </div>
      <div className={styles.footer}>
        <div className={`${styles.block} ${styles.button}`} />
        <div className={`${styles.block} ${styles.button}`} />
      </div>
    </div>
  );
}
