import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Package,
  FileText,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Calendar,
  Clock,
  Sparkles,
} from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { getPlatformKPIs, getPlatformInventoryHealth, getActivityChartData } from '../../data/adminData';
import styles from './admin.module.css';

const TIME_RANGES = ['7D', '30D', '90D', '6M', '12M'];

export default function AdminOverviewPage() {
  const [timeRange, setTimeRange] = useState('30D');

  const kpiData = getPlatformKPIs(timeRange);
  const healthData = getPlatformInventoryHealth();
  const chartData = getActivityChartData(timeRange);

  // Maximum value for CSS bar normalization
  const maxGmv = Math.max(...chartData.map(c => c.gmv));

  return (
    <AdminLayout>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Platform Overview</h1>
          <p className={styles.pageSubtitle}>
            Monitor Dead2Deal marketplace activity, users, inventory and transactions.
          </p>
        </div>

        {/* Date Filters */}
        <div className={styles.headerActions}>
          <div className={styles.tabGroup}>
            {TIME_RANGES.map((range) => (
              <button
                key={range}
                type="button"
                className={`${styles.tabBtn} ${timeRange === range ? styles.tabBtnActive : ''}`}
                onClick={() => setTimeRange(range)}
              >
                {range === '7D' ? '7 Days' :
                 range === '30D' ? '30 Days' :
                 range === '90D' ? '90 Days' :
                 range === '6M' ? '6 Months' : '12 Months'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 8 Primary Platform KPI Cards */}
      <div className={styles.kpiGrid}>
        {/* Total Users */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Total Users</span>
            <div className={styles.kpiIconWrap}><Users size={16} /></div>
          </div>
          <p className={styles.kpiValue}>{kpiData.totalUsers.toLocaleString('en-IN')}</p>
          <p className={styles.kpiSub}>
            <span className={styles.kpiDeltaPos}>+14.8%</span>
            <span>vs previous period</span>
          </p>
        </div>

        {/* Active Sellers */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Active Sellers</span>
            <div className={styles.kpiIconWrap} style={{ color: '#059669', background: '#ecfdf5' }}>
              <Package size={16} />
            </div>
          </div>
          <p className={styles.kpiValue}>{kpiData.activeSellers.toLocaleString('en-IN')}</p>
          <p className={styles.kpiSub}>
            <span>Tier-1 industrial manufacturers</span>
          </p>
        </div>

        {/* Active Buyers */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Active Buyers</span>
            <div className={styles.kpiIconWrap} style={{ color: '#0284c7', background: '#f0f9ff' }}>
              <Users size={16} />
            </div>
          </div>
          <p className={styles.kpiValue}>{kpiData.activeBuyers.toLocaleString('en-IN')}</p>
          <p className={styles.kpiSub}>
            <span className={styles.kpiDeltaPos}>+22.4%</span>
            <span>procurement growth</span>
          </p>
        </div>

        {/* Active Inventory SKUs */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Active Inventory</span>
            <div className={styles.kpiIconWrap}><Package size={16} /></div>
          </div>
          <p className={styles.kpiValue}>{kpiData.activeInventory.toLocaleString('en-IN')}</p>
          <p className={styles.kpiSub}>
            <span>Listed surplus lots &amp; assets</span>
          </p>
        </div>

        {/* Total Inventory Value */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Inventory Value</span>
            <div className={styles.kpiIconWrap} style={{ color: '#059669', background: '#ecfdf5' }}>
              <TrendingUp size={16} />
            </div>
          </div>
          <p className={styles.kpiValue}>
            ₹{(kpiData.totalInventoryValue / 10000000).toFixed(2)}Cr
          </p>
          <p className={styles.kpiSub}>
            <span>Catalog gross listed value</span>
          </p>
        </div>

        {/* Active RFQs */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Active RFQs</span>
            <div className={styles.kpiIconWrap} style={{ color: '#d97706', background: '#fffbeb' }}>
              <FileText size={16} />
            </div>
          </div>
          <p className={styles.kpiValue}>{kpiData.activeRfqs.toLocaleString('en-IN')}</p>
          <p className={styles.kpiSub}>
            <span>Bilateral quotes negotiating</span>
          </p>
        </div>

        {/* Active Deals / Orders */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Active Deals</span>
            <div className={styles.kpiIconWrap} style={{ color: '#7c3aed', background: '#f5f3ff' }}>
              <ShoppingBag size={16} />
            </div>
          </div>
          <p className={styles.kpiValue}>{kpiData.activeDeals.toLocaleString('en-IN')}</p>
          <p className={styles.kpiSub}>
            <span>In escrow &amp; dispatch</span>
          </p>
        </div>

        {/* Total Transaction Value (GMV) */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiTitle}>Transaction Value</span>
            <div className={styles.kpiIconWrap} style={{ color: '#059669', background: '#ecfdf5' }}>
              <TrendingUp size={16} />
            </div>
          </div>
          <p className={styles.kpiValue} style={{ color: '#059669' }}>
            ₹{(kpiData.totalTransactionValue / 10000000).toFixed(2)}Cr
          </p>
          <p className={styles.kpiSub}>
            <span className={styles.kpiDeltaPos}>+31.2%</span>
            <span>liquidation throughput</span>
          </p>
        </div>
      </div>

      {/* Platform Activity & Trends (Dynamic Chart) */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Platform Liquidation &amp; Transaction Activity</h2>
            <p className={styles.cardSubtitle}>
              Gross Merchandise Value (GMV), bilateral RFQ volumes, and new corporate onboarding for {timeRange}
            </p>
          </div>
          <span className={`${styles.badge} ${styles.badgeSuccess}`}>Live Telemetry</span>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {chartData.map((item, idx) => {
              const pct = Math.max(12, Math.round((item.gmv / maxGmv) * 100));
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 70, fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                    {item.date}
                  </span>
                  <div style={{ flex: 1, background: '#f1f5f9', height: 26, borderRadius: 6, overflow: 'hidden', position: 'relative' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #0f172a 0%, #059669 100%)',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        paddingRight: 8,
                        color: '#ffffff',
                        fontSize: 11,
                        fontWeight: 700,
                        transition: 'width 0.4s ease',
                      }}
                    >
                      ₹{(item.gmv / 100000).toFixed(1)}L
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, width: 190, fontSize: 11.5, color: '#475569' }}>
                    <span><strong>{item.rfqs}</strong> RFQs</span>
                    <span><strong>{item.listings}</strong> listings</span>
                    <span><strong>+{item.signups}</strong> users</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Platform Inventory Health Breakdown */}
      {/* Standard seller-declared condition classifications only */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Platform-Level Inventory Health Breakdown</h2>
            <p className={styles.cardSubtitle}>
              Macro health categorization across active marketplace surplus (Zero letter-grade classifications)
            </p>
          </div>
          <span className={`${styles.badge} ${styles.badgeInfo}`}>4 Ageing Tiers</span>
        </div>
        <div className={styles.cardBody}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
            {healthData.map((tier) => (
              <div
                key={tier.category}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: 16,
                  backgroundColor: tier.bgColor,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{tier.label}</span>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                    backgroundColor: '#ffffff', color: tier.badgeColor, border: `1px solid ${tier.badgeColor}`
                  }}>
                    {tier.percentage}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{tier.value}</span>
                  <span style={{ fontSize: 12, color: '#64748b' }}>({tier.skuCount} SKUs)</span>
                </div>
                <p style={{ fontSize: 12, color: '#475569', margin: 0, lineHeight: 1.4 }}>
                  {tier.description}
                </p>
                <div style={{ fontSize: 11, fontWeight: 600, color: tier.badgeColor, marginTop: 'auto', paddingTop: 6 }}>
                  {tier.trend}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Action Shortcuts & Operational Queue Alerts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        {/* Pending KYC Action Card */}
        <div className={styles.card} style={{ margin: 0 }}>
          <div className={styles.cardHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="#059669" />
              <h3 className={styles.cardTitle}>KYC Verification Queue</h3>
            </div>
            <span className={`${styles.badge} ${styles.badgeWarning}`}>1 Pending</span>
          </div>
          <div className={styles.cardBody} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 13, color: '#475569', margin: 0 }}>
              Coromandel Petrochem Agencies submitted registration documents awaiting checklist audit.
            </p>
            <Link to="/admin/kyc" className={`${styles.btn} ${styles.btnPrimary}`} style={{ alignSelf: 'flex-start' }}>
              Review Submissions →
            </Link>
          </div>
        </div>

        {/* Active Disputes Action Card */}
        <div className={styles.card} style={{ margin: 0 }}>
          <div className={styles.cardHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="#dc2626" />
              <h3 className={styles.cardTitle}>Active Claims &amp; Disputes</h3>
            </div>
            <span className={`${styles.badge} ${styles.badgeDanger}`}>1 Open</span>
          </div>
          <div className={styles.cardBody} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 13, color: '#475569', margin: 0 }}>
              #DSP-2024-089 for ₹18.75L is awaiting bilateral damage settlement between BuildRight and KSB.
            </p>
            <Link to="/admin/disputes" className={`${styles.btn} ${styles.btnPrimary}`} style={{ alignSelf: 'flex-start' }}>
              Inspect Claims →
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
