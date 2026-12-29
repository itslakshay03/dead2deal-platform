import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart,
  Users,
  Package,
  FileText,
  Clock,
  IndianRupee,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { getPlatformKPIs } from '../../data/adminData';
import styles from './admin.module.css';

const RANGES = ['7D', '30D', '90D', '6M', '12M'];

const CATEGORY_STATS = [
  { name: 'Industrial Machinery', gmv: '₹94.5L', share: 44, velocity: '32 days', rfqConv: '68%' },
  { name: 'Electrical & Electronics', gmv: '₹52.1L', share: 24, velocity: '28 days', rfqConv: '72%' },
  { name: 'Metals & Raw Materials', gmv: '₹38.4L', share: 18, velocity: '19 days', rfqConv: '81%' },
  { name: 'Chemicals & Polymers', gmv: '₹18.2L', share: 9, velocity: '45 days', rfqConv: '54%' },
  { name: 'Packaging Materials', gmv: '₹10.8L', share: 5, velocity: '14 days', rfqConv: '88%' },
];

const AGEING_DISTRIBUTION = [
  { bracket: '0–30 Days (Fresh Surplus)', pct: 45, skus: 580, value: '₹2.18Cr', color: '#059669' },
  { bracket: '31–90 Days (Standard Moving)', pct: 23, skus: 298, value: '₹1.12Cr', color: '#0284c7' },
  { bracket: '91–150 Days (At Risk)', pct: 14, skus: 182, value: '₹68.0L', color: '#d97706' },
  { bracket: '150+ Days (Stagnant Dead Stock)', pct: 18, skus: 224, value: '₹84.2L', color: '#dc2626' },
];

export default function AdminAnalyticsPage() {
  const [timeRange, setTimeRange] = useState('30D');
  const kpiData = getPlatformKPIs(timeRange);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Platform Macro Analytics</h1>
          <p className={styles.pageSubtitle}>
            Holistic marketplace metrics, GMV velocity, RFQ conversion funnels, and liquidation efficiency.
          </p>
        </div>

        <div className={styles.headerActions}>
          <div className={styles.tabGroup}>
            {RANGES.map(r => (
              <button
                key={r}
                type="button"
                className={`${styles.tabBtn} ${timeRange === r ? styles.tabBtnActive : ''}`}
                onClick={() => setTimeRange(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Macro Conversion Metrics Grid */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiTitle}>Platform GMV</span>
          <p className={styles.kpiValue} style={{ color: '#059669' }}>
            ₹{(kpiData.totalTransactionValue / 10000000).toFixed(2)}Cr
          </p>
          <p className={styles.kpiSub}>Total settled escrow payments</p>
        </div>

        <div className={styles.kpiCard}>
          <span className={styles.kpiTitle}>RFQ Conversion</span>
          <p className={styles.kpiValue} style={{ color: '#0284c7' }}>
            64.2%
          </p>
          <p className={styles.kpiSub}>Quotes converted into orders</p>
        </div>

        <div className={styles.kpiCard}>
          <span className={styles.kpiTitle}>Average Deal Value</span>
          <p className={styles.kpiValue}>
            ₹3.19 Lakhs
          </p>
          <p className={styles.kpiSub}>Per completed transaction</p>
        </div>

        <div className={styles.kpiCard}>
          <span className={styles.kpiTitle}>Avg. Days to Deal</span>
          <p className={styles.kpiValue}>
            24.6 Days
          </p>
          <p className={styles.kpiSub}>From listing creation to order</p>
        </div>
      </div>

      {/* Category Performance Matrix */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Category Performance &amp; Liquidation Velocity</h2>
            <p className={styles.cardSubtitle}>
              Contribution to platform volume, sales velocity, and RFQ conversion rates by industrial category
            </p>
          </div>
          <span className={`${styles.badge} ${styles.badgeSuccess}`}>Top Performing: Machinery</span>
        </div>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Volume Contribution</th>
                <th>GMV Transacted</th>
                <th>Avg. Velocity</th>
                <th>RFQ Conversion</th>
              </tr>
            </thead>
            <tbody>
              {CATEGORY_STATS.map(cat => (
                <tr key={cat.name}>
                  <td style={{ fontWeight: 600, color: '#0f172a' }}>{cat.name}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, background: '#f1f5f9', height: 8, borderRadius: 999, overflow: 'hidden', width: 100 }}>
                        <div style={{ width: `${cat.share * 2}%`, height: '100%', background: '#059669', borderRadius: 999 }} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>{cat.share}%</span>
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: '#059669' }}>{cat.gmv}</td>
                  <td>{cat.velocity}</td>
                  <td>
                    <span className={`${styles.badge} ${styles.badgeSuccess}`}>{cat.rfqConv}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inventory Ageing Distribution */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Platform Inventory Ageing Distribution</h2>
            <p className={styles.cardSubtitle}>
              Breakdown of total catalog surplus across duration brackets
            </p>
          </div>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {AGEING_DISTRIBUTION.map(item => (
              <div key={item.bracket}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{item.bracket}</span>
                  <span style={{ fontWeight: 700, color: item.color }}>{item.value} ({item.skus} SKUs) • {item.pct}%</span>
                </div>
                <div style={{ background: '#f1f5f9', height: 12, borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${item.pct}%`, height: '100%', backgroundColor: item.color, borderRadius: 999 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Buyer Demand Heat Index */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Buyer Demand Heat Index</h2>
            <p className={styles.cardSubtitle}>
              Aggregate procurement searches and unmet quote demand across Indian manufacturing corridors
            </p>
          </div>
          <span className={`${styles.badge} ${styles.badgeInfo}`}>High Liquidity</span>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div style={{ padding: 14, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>Top Search Term</span>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Submersible Pumps</p>
              <span style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>142 RFQs this month</span>
            </div>
            <div style={{ padding: 14, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>Top Industrial Hub</span>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Mumbai–Pune Belt</p>
              <span style={{ fontSize: 11.5, color: '#0284c7', fontWeight: 600 }}>38% of total inquiries</span>
            </div>
            <div style={{ padding: 14, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>Supply Deficit</span>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>HT Switchgear Panels</p>
              <span style={{ fontSize: 11.5, color: '#d97706', fontWeight: 600 }}>Buyer demand exceeds stock 3:1</span>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
