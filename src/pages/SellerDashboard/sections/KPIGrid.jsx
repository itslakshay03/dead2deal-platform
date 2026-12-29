import React from 'react';
import {
  TrendingUp, TrendingDown, IndianRupee, Package,
  AlertTriangle, Zap, Users, MessageSquare
} from 'lucide-react';
import { dashboardKPIs } from '../../../data/dashboard';
import styles from './KPIGrid.module.css';

function formatCurrency(amount) {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000)   return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000)     return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
}

const KPI_CONFIG = [
  {
    key: 'totalInventoryValue',
    icon: IndianRupee,
    accentColor: '#059669',
    type: 'currency',
    id: 'kpi-total-inventory',
  },
  {
    key: 'deadStockValue',
    icon: Package,
    accentColor: '#dc2626',
    type: 'currency',
    id: 'kpi-dead-stock',
  },
  {
    key: 'atRiskInventory',
    icon: AlertTriangle,
    accentColor: '#d97706',
    type: 'currency',
    id: 'kpi-at-risk',
  },
  {
    key: 'recoveryOpportunity',
    icon: Zap,
    accentColor: '#059669',
    type: 'currency',
    id: 'kpi-recovery-opp',
  },
  {
    key: 'activeBuyers',
    icon: Users,
    accentColor: '#0284c7',
    type: 'count',
    id: 'kpi-active-buyers',
  },
  {
    key: 'pendingRFQs',
    icon: MessageSquare,
    accentColor: '#7c3aed',
    type: 'count',
    id: 'kpi-pending-rfqs',
  },
];

function KPICard({ config }) {
  const data = dashboardKPIs[config.key];
  const Icon = config.icon;
  const value = config.type === 'currency'
    ? formatCurrency(data.amount)
    : data.count.toLocaleString('en-IN');

  const isPositiveTrend = data.trendUp;

  return (
    <div
      className={styles.card}
      style={{ '--accent': config.accentColor }}
      id={config.id}
    >
      <div className={styles.cardTop}>
        <div className={styles.iconWrap} style={{ background: `${config.accentColor}18` }}>
          <Icon size={18} style={{ color: config.accentColor }} />
        </div>
        <span
          className={`${styles.trend} ${isPositiveTrend ? styles.trendUp : styles.trendDown}`}
        >
          {isPositiveTrend ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {data.trend}
        </span>
      </div>
      <div className={styles.cardValue}>{value}</div>
      <div className={styles.cardLabel}>{data.label}</div>
      <p className={styles.cardDesc}>{data.description}</p>
    </div>
  );
}

export default function KPIGrid() {
  return (
    <section className={styles.grid} aria-label="KPI Overview">
      {KPI_CONFIG.map(cfg => (
        <KPICard key={cfg.key} config={cfg} />
      ))}
    </section>
  );
}
