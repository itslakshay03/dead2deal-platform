import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Package, IndianRupee, TrendingUp } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getRecoveryDetail, fmtL, fmtINR, ANALYTICS_DISCLAIMER } from '../../data/analytics';
import styles from './Analytics.module.css';

export default function AnalyticsDetailPage() {
  const { id } = useParams();
  const rec    = getRecoveryDetail(id);

  if (!rec) {
    return (
      <DashboardLayout>
        <div className={styles.pageContent}>
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>📊</span>
            <p className={styles.emptyTitle}>Recovery Record Not Found</p>
            <p className={styles.emptyText}>
              This deal record does not exist or has not been completed yet.
            </p>
            <Link to="/analytics" className={styles.emptyBtn}>← Back to Analytics</Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className={styles.pageContent}>

        {/* Back */}
        <Link to="/analytics" className={styles.exportBtn} style={{ width: 'fit-content' }}>
          <ArrowLeft size={14} /> Back to Analytics
        </Link>

        {/* Header */}
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.pageTitle}>Recovery Detail</h1>
            <p className={styles.pageSubtitle}>{rec.product} · {rec.sku}</p>
          </div>
          <span
            style={{
              background: '#f0fdf4', color: '#15803d',
              padding: '4px 16px', borderRadius: 9999,
              fontSize: '0.75rem', fontWeight: 700,
              alignSelf: 'flex-start', marginTop: 4,
            }}
          >
            ✓ {rec.status}
          </span>
        </div>

        <p className={styles.disclaimer}>ⓘ {ANALYTICS_DISCLAIMER}</p>

        {/* ── KPI Summary ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)' }}>
          {[
            { label: 'Original Value',   value: fmtL(rec.originalValue),  color: '', icon: <Package size={13} /> },
            { label: 'Recovered Value',  value: fmtL(rec.recoveredValue), color: styles.kpiValueGreen, icon: <IndianRupee size={13} /> },
            { label: 'Recovery Rate',    value: `${rec.recoveryRate}%`,   color: styles.kpiValueGreen, icon: <TrendingUp size={13} /> },
            { label: 'Days to Recovery', value: `${rec.daysToRecover} days`, color: styles.kpiValuePurple, icon: <Clock size={13} /> },
          ].map(({ label, value, color, icon }) => (
            <div key={label} className={styles.kpiCard}>
              <p className={styles.kpiLabel}>{label}</p>
              <p className={`${styles.kpiValue} ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── 2-col detail ── */}
        <div className={styles.twoCol}>

          {/* Transaction detail */}
          <div className={styles.panel}>
            <p className={styles.panelTitle}>Transaction Summary</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {[
                ['Product',         rec.product],
                ['SKU',             rec.sku],
                ['Quantity Sold',   `${rec.quantity} units`],
                ['Original Value',  fmtL(rec.originalValue)],
                ['Recovered Value', fmtL(rec.recoveredValue)],
                ['Discount Given',  `${rec.discount}%`],
                ['Recovery Rate',   `${rec.recoveryRate}%`],
                ['Channel',         rec.channel],
                ['Completed On',    rec.completedOn],
                ['Days to Recover', `${rec.daysToRecover} days`],
              ].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 'var(--space-2)', borderBottom: '1px solid var(--color-gray-50)', fontSize: 'var(--font-size-sm)' }}>
                  <span style={{ color: 'var(--color-gray-400)' }}>{label}</span>
                  <span style={{ fontWeight: 700, color: 'var(--color-navy-900)' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recovery analysis */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>

            {/* Buyer info */}
            <div className={styles.panel}>
              <p className={styles.panelTitle}>Buyer</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <p style={{ fontSize: 'var(--font-size-base)', fontWeight: 800, color: 'var(--color-navy-900)', margin: 0 }}>{rec.buyer}</p>
                <span
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f0fdf4', color: '#15803d', fontSize: '0.65rem', fontWeight: 700, padding: '2px 10px', borderRadius: 9999, width: 'fit-content' }}
                >
                  <CheckCircle2 size={10} /> Business Verified
                </span>
              </div>
              <Link
                to={`/buyer-matching/${rec.buyerId}`}
                className={styles.exportBtn}
                style={{ width: 'fit-content', marginTop: 'var(--space-2)' }}
                id="detail-view-buyer"
              >
                View Buyer Profile →
              </Link>
            </div>

            {/* Recovery breakdown */}
            <div className={styles.panel}>
              <p className={styles.panelTitle}>Value Recovery Breakdown</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {/* Original */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-gray-400)', fontWeight: 600 }}>Original Inventory Value</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>{fmtL(rec.originalValue)}</span>
                  </div>
                  <div style={{ height: 12, background: 'var(--color-gray-100)', borderRadius: 9999, overflow: 'hidden' }}>
                    <div style={{ width: '100%', height: '100%', background: 'var(--color-gray-300)', borderRadius: 9999 }} />
                  </div>
                </div>
                {/* Recovered */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-gray-400)', fontWeight: 600 }}>Recovered Value</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-emerald-600)' }}>{fmtL(rec.recoveredValue)}</span>
                  </div>
                  <div style={{ height: 12, background: 'var(--color-gray-100)', borderRadius: 9999, overflow: 'hidden' }}>
                    <div style={{ width: `${rec.recoveryRate}%`, height: '100%', background: 'linear-gradient(90deg,#059669,#10b981)', borderRadius: 9999 }} />
                  </div>
                </div>
                {/* Rate */}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 'var(--space-2)', borderTop: '1px solid var(--color-gray-100)' }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', fontWeight: 600 }}>
                    Recovery Rate = Recovered ÷ Original × 100
                  </span>
                  <span style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, color: 'var(--color-emerald-600)' }}>
                    {rec.recoveryRate}%
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <Link to={`/offers/${rec.offerId}`} className={styles.exportBtn} id="detail-view-deal">
                View Deal →
              </Link>
              <Link to="/analytics" className={styles.exportBtn}>← All Analytics</Link>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}
