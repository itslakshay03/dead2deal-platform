import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { getPlatformStats } from '../../services/statsService';
import styles from './AuthLayout.module.css';

/**
 * The numbers beside the sign-in form are the platform's own counts.
 *
 * This panel used to claim 2,500 verified businesses, ₹850Cr listed and a 78% recovery rate,
 * and carried a testimonial from a named person who does not exist. Those are claims a visitor
 * would reasonably believe, so they now come from /stats and are shown only when they are real.
 */
function useTrustStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getPlatformStats().then((s) => { if (!cancelled) setStats(s); });
    return () => { cancelled = true; };
  }, []);
  return stats;
}

const formatINRShort = (value) => {
  const n = Number(value) || 0;
  if (n >= 1e7) return `\u20b9${(n / 1e7).toFixed(n >= 1e8 ? 0 : 1)}Cr+`;
  if (n >= 1e5) return `\u20b9${(n / 1e5).toFixed(0)}L+`;
  return `\u20b9${n.toLocaleString('en-IN')}`;
};

export default function AuthLayout({ children, title, subtitle, altText, altLinkText, altLinkTo }) {
  const stats = useTrustStats();
  const trustTiles = [];
  if (stats?.verifiedBusinesses > 0) trustTiles.push({ value: stats.verifiedBusinesses.toLocaleString('en-IN'), label: 'KYC-verified businesses' });
  if (stats?.inventoryValueListed > 0) trustTiles.push({ value: formatINRShort(stats.inventoryValueListed), label: 'Inventory Listed' });
  if (stats?.activeListings > 0) trustTiles.push({ value: stats.activeListings.toLocaleString('en-IN'), label: 'Live Listings' });

  return (
    <div className={styles.page}>
      {/* Left panel — brand side */}
      <div className={styles.leftPanel}>
        <div className={styles.leftContent}>
          {/* Logo */}
          <Link to="/" className={styles.logoWrap}>
            <div className={styles.logoIcon}>
              <Package size={24} strokeWidth={2.5} />
            </div>
            <div className={styles.logoText}>
              <span className={styles.logoName}>Dead2Deal</span>
              <span className={styles.logoTag}>B2B Inventory Recovery</span>
            </div>
          </Link>

          {/* Tagline */}
          <div className={styles.brandBlock}>
            <h2 className={styles.brandHeadline}>Turn Dead Stock<br />into Live Deals.</h2>
            <p className={styles.brandSub}>
              India's B2B platform for recovering value from surplus, slow-moving, and dead inventory.
            </p>
          </div>

          {/* Real platform counts; nothing is shown until there is something to show. */}
          {trustTiles.length > 0 && (
            <div className={styles.trustStats}>
              {trustTiles.map((tile) => (
                <div className={styles.trustStat} key={tile.label}>
                  <span className={styles.trustNum}>{tile.value}</span>
                  <span className={styles.trustLabel}>{tile.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right panel — form side */}
      <div className={styles.rightPanel}>
        <div className={styles.formWrapper}>
          {/* Mobile logo */}
          <Link to="/" className={styles.mobileLogo}>
            <div className={styles.mobileLogoIcon}><Package size={18} strokeWidth={2.5} /></div>
            <span className={styles.mobileLogoName}>Dead2Deal</span>
          </Link>

          {title && (
            <div className={styles.formHeader}>
              <h1 className={styles.formTitle}>{title}</h1>
              {subtitle && <p className={styles.formSubtitle}>{subtitle}</p>}
            </div>
          )}

          {children}

          {altText && altLinkTo && (
            <p className={styles.altLink}>
              {altText}{' '}
              <Link to={altLinkTo} className={styles.altLinkAnchor}>{altLinkText}</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
