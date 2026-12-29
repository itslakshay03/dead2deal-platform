import React from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import styles from './AuthLayout.module.css';

export default function AuthLayout({ children, title, subtitle, altText, altLinkText, altLinkTo }) {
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

          {/* Trust stats */}
          <div className={styles.trustStats}>
            <div className={styles.trustStat}>
              <span className={styles.trustNum}>2,500+</span>
              <span className={styles.trustLabel}>Verified Businesses</span>
            </div>
            <div className={styles.trustStat}>
              <span className={styles.trustNum}>₹850Cr+</span>
              <span className={styles.trustLabel}>Inventory Listed</span>
            </div>
            <div className={styles.trustStat}>
              <span className={styles.trustNum}>78%</span>
              <span className={styles.trustLabel}>Avg. Recovery Rate</span>
            </div>
          </div>

          {/* Quote */}
          <blockquote className={styles.quote}>
            "Dead2Deal helped us recover ₹18L from inventory that had been sitting for over 6 months."
            <cite className={styles.quoteCite}>— Rajesh Kumar, ABC Industrial Solutions</cite>
          </blockquote>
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
