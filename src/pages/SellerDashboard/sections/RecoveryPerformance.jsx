import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { recoveryPerformance } from '../../../data/dashboard';
import styles from './RecoveryPerformance.module.css';

function formatValue(item) {
  if (item.amount !== undefined) {
    if (item.amount >= 100000) return `₹${(item.amount / 100000).toFixed(1)}L`;
    return `₹${item.amount.toLocaleString('en-IN')}`;
  }
  if (item.unit === '%')    return `${item.value}%`;
  if (item.unit === 'days') return `${item.value} days`;
  return item.value.toLocaleString('en-IN');
}

const METRICS = [
  { key: 'inventoryListed',  icon: '📦', accentColor: '#0284c7' },
  { key: 'inventorySold',    icon: '✅', accentColor: '#059669' },
  { key: 'valueRecovered',   icon: '₹',  accentColor: '#059669' },
  { key: 'avgRecoveryRate',  icon: '📈', accentColor: '#7c3aed' },
  { key: 'avgDaysToSell',    icon: '🕐', accentColor: '#d97706' },
];

export default function RecoveryPerformance() {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>Recovery Performance</h2>
        <p className={styles.cardSubtitle}>Prototype demo data — not live platform statistics</p>
      </div>

      <div className={styles.metricsGrid}>
        {METRICS.map(({ key, icon, accentColor }) => {
          const data = recoveryPerformance[key];
          const val = formatValue(data);
          return (
            <div key={key} className={styles.metricCard} style={{ '--accent': accentColor }}>
              <span className={styles.metricIcon}>{icon}</span>
              <span className={styles.metricValue}>{val}</span>
              <span className={styles.metricLabel}>{data.label}</span>
              <span className={`${styles.metricTrend} ${data.trendUp ? styles.trendUp : styles.trendDown}`}>
                {data.trendUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {data.trend}
              </span>
            </div>
          );
        })}
      </div>

      {/* Recovery rate gauge */}
      <div className={styles.gaugeSection}>
        <div className={styles.gaugeLabels}>
          <span className={styles.gaugeTitle}>Average Recovery Rate</span>
          <span className={styles.gaugeValue}>{recoveryPerformance.avgRecoveryRate.value}%</span>
        </div>
        <div className={styles.gaugeBar}>
          <div
            className={styles.gaugeFill}
            style={{ width: `${recoveryPerformance.avgRecoveryRate.value}%` }}
          />
          <div
            className={styles.gaugeMarker}
            style={{ left: `${recoveryPerformance.avgRecoveryRate.value}%` }}
          />
        </div>
        <div className={styles.gaugeScale}>
          <span>0%</span>
          <span>Industry avg: ~65%</span>
          <span>100%</span>
        </div>
      </div>

      {/* CTA → Analytics */}
      <Link
        to="/analytics"
        id="dashboard-view-analytics"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: '0.78rem', fontWeight: 700, color: '#059669',
          textDecoration: 'none', marginTop: 4,
        }}
      >
        View Recovery Analytics <ArrowRight size={13} />
      </Link>
    </div>
  );
}
