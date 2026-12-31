import React from 'react';
import { TrendingUp, TrendingDown, Minus, ArrowRight, AlertTriangle } from 'lucide-react';
import { recoveryOpportunities } from '../../../data/dashboard';
import styles from './RecoveryOpportunities.module.css';

function formatCurrency(v) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000)   return `₹${(v / 1000).toFixed(0)}K`;
  return `₹${v}`;
}

const riskColors = {
  High:   { bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5' },
  Medium: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  Low:    { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
};

const demandColors = {
  'High':     '#059669',
  'Moderate': '#d97706',
  'Low':      '#dc2626',
};

function TrendIcon({ trend }) {
  if (trend === 'Increasing') return <TrendingUp size={12} color="#059669" />;
  if (trend === 'Declining')  return <TrendingDown size={12} color="#dc2626" />;
  return <Minus size={12} color="#9ca3af" />;
}

export default function RecoveryOpportunities() {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Top Recovery Opportunities</h2>
          <p className={styles.sectionSub}>Inventory items requiring priority attention to maximise value recovery</p>
        </div>
        <button className={styles.viewAllBtn}>
          View All <ArrowRight size={14} />
        </button>
      </div>

      <div className={styles.grid}>
        {recoveryOpportunities.map(item => {
          const risk = riskColors[item.riskLevel] || riskColors.Low;
          return (
            <div key={item.id} className={styles.card}>
              {/* Card header */}
              <div className={styles.cardTop}>
                <img
                  src={item.image}
                  alt={item.product}
                  className={styles.productImg}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  onError={e => { e.target.style.display = 'none'; }}
                />
                <div className={styles.productInfo}>
                  <p className={styles.productName}>{item.product}</p>
                  <p className={styles.productCat}>{item.category}</p>
                </div>
                <span
                  className={styles.riskBadge}
                  style={{ background: risk.bg, color: risk.color, border: `1px solid ${risk.border}` }}
                >
                  <AlertTriangle size={10} />
                  {item.riskLevel} Risk
                </span>
              </div>

              {/* Metrics row */}
              <div className={styles.metricsRow}>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Qty</span>
                  <span className={styles.metricValue}>{item.quantity} {item.unit}</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Inventory Value</span>
                  <span className={styles.metricValue}>{formatCurrency(item.inventoryValue)}</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Age</span>
                  <span className={styles.metricValue}>{item.inventoryAge} days</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Demand</span>
                  <span className={styles.metricValue} style={{ color: demandColors[item.demand] }}>
                    {item.demand}
                    <TrendIcon trend={item.demandTrend} />
                  </span>
                </div>
              </div>

              {/* Recovery */}
              <div className={styles.recoveryBar}>
                <div className={styles.recoveryBarLabels}>
                  <span className={styles.recoveryLabel}>Est. Recoverable Value</span>
                  <span className={styles.recoveryRate}>{item.recoveryRate}% recovery rate</span>
                </div>
                <div className={styles.recoveryValues}>
                  <span className={styles.recoverableAmount}>{formatCurrency(item.estimatedRecovery)}</span>
                  <span className={styles.inventoryAmount}>of {formatCurrency(item.inventoryValue)}</span>
                </div>
                <div className={styles.progressOuter}>
                  <div
                    className={styles.progressInner}
                    style={{ width: `${item.recoveryRate}%` }}
                  />
                </div>
              </div>

              {/* Recommendation */}
              <div className={styles.recommendation}>
                <p className={styles.recLabel}>Recommended Action</p>
                <p className={styles.recText}>{item.recommendedAction}</p>
              </div>

              {/* CTA */}
              <button className={styles.actionBtn}>
                {item.actionLabel} <ArrowRight size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
