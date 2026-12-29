import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus, Users, ArrowRight } from 'lucide-react';
import { buyerDemandData } from '../../../data/dashboard';
import styles from './BuyerDemand.module.css';

const trendIcon = {
  Increasing: <TrendingUp size={12} color="#059669" />,
  Stable:     <Minus size={12} color="#9ca3af" />,
  Declining:  <TrendingDown size={12} color="#dc2626" />,
};

const trendColor = {
  Increasing: '#059669',
  Stable:     '#6b7280',
  Declining:  '#dc2626',
};

export default function BuyerDemand() {
  const { categories, activeSegments, recentRFQActivity } = buyerDemandData;

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>
            <Users size={15} className={styles.titleIcon} />
            Buyer Demand
          </h2>
          <p className={styles.cardSubtitle}>Active demand signals by category this week</p>
        </div>
        <div className={styles.rfqStat}>
          <span className={styles.rfqNum}>{recentRFQActivity.thisWeek}</span>
          <span className={styles.rfqLabel}>RFQs this week</span>
          <span className={styles.rfqChange}>{recentRFQActivity.change}</span>
        </div>
      </div>

      {/* Category demand bars */}
      <div className={styles.categoryList}>
        {categories.map(cat => (
          <div key={cat.name} className={styles.categoryItem}>
            <div className={styles.catLabelRow}>
              <span className={styles.catName}>{cat.name}</span>
              <span className={styles.catMeta} style={{ color: trendColor[cat.trend] }}>
                {trendIcon[cat.trend]}
                {cat.trend}
              </span>
              <span className={styles.catBuyers}>{cat.buyers} buyers</span>
            </div>
            <div className={styles.barOuter}>
              <div
                className={styles.barInner}
                style={{
                  width: `${cat.demand}%`,
                  background: cat.demand > 80 ? '#059669' : cat.demand > 60 ? '#0284c7' : cat.demand > 40 ? '#d97706' : '#9ca3af'
                }}
              />
            </div>
            <div className={styles.catFooter}>
              <span className={styles.demandScore}>{cat.demand}% demand score</span>
              <span className={styles.catRFQs}>{cat.rfqs} active RFQs</span>
            </div>
          </div>
        ))}
      </div>

      {/* Active buyer segments */}
      <div className={styles.segmentsSection}>
        <p className={styles.segTitle}>Active Buyer Segments</p>
        <div className={styles.segmentList}>
          {activeSegments.map(seg => (
            <div key={seg.name} className={styles.segmentItem}>
              <span className={styles.segName}>{seg.name}</span>
              <span className={styles.segCount}>{seg.count}</span>
              <span className={`${styles.segTrend} ${seg.trend === 'up' ? styles.trendUp : seg.trend === 'down' ? styles.trendDown : styles.trendStable}`}>
                {seg.trend === 'up' ? '↑' : seg.trend === 'down' ? '↓' : '→'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA → Buyer Matching */}
      <Link
        to="/buyer-matching"
        id="dashboard-view-buyer-matches"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: '0.78rem', fontWeight: 700, color: '#059669',
          textDecoration: 'none', marginTop: 4,
        }}
      >
        View Buyer Matches <ArrowRight size={13} />
      </Link>
    </div>
  );
}
