import React, { useState } from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { deadStockRiskItems } from '../../../data/dashboard';
import ConditionBadge from '../../../components/ui/ConditionBadge';
import styles from './DeadStockRisk.module.css';

function formatCurrency(v) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  return `₹${v.toLocaleString('en-IN')}`;
}

const riskConfig = {
  High:   { bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5' },
  Medium: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  Low:    { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
};

const trendConfig = {
  'Increasing': { color: '#dc2626', label: '↑ Increasing' },
  'Stable':     { color: '#9ca3af', label: '→ Stable'    },
  'Declining':  { color: '#059669', label: '↓ Declining'  }, // declining demand = bad for seller
};

const RISK_FILTERS = ['All', 'High', 'Medium', 'Low'];

export default function DeadStockRisk() {
  const [activeFilter, setActiveFilter] = useState('All');

  const filtered = activeFilter === 'All'
    ? deadStockRiskItems
    : deadStockRiskItems.filter(i => i.riskLevel === activeFilter);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>
            <AlertTriangle size={16} className={styles.titleIcon} />
            Dead Stock Risk
          </h2>
          <p className={styles.cardSubtitle}>Inventory by movement risk level — not a condition grade</p>
        </div>
        <div className={styles.filterRow}>
          {RISK_FILTERS.map(f => (
            <button
              key={f}
              className={`${styles.filterBtn} ${activeFilter === f ? styles.filterBtnActive : ''}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Product</th>
              <th className={styles.th}>Condition</th>
              <th className={styles.th}>Age</th>
              <th className={styles.th}>Value</th>
              <th className={styles.th}>Risk</th>
              <th className={styles.th}>Demand</th>
              <th className={styles.th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => {
              const rc = riskConfig[item.riskLevel];
              const tc = trendConfig[item.demandTrend];
              return (
                <tr key={item.id} className={styles.tr}>
                  <td className={styles.td}>
                    <div className={styles.productCell}>
                      <p className={styles.productName}>{item.product}</p>
                      <span className={styles.productCat}>{item.category}</span>
                    </div>
                  </td>
                  <td className={styles.td}>
                    <ConditionBadge condition={item.condition} showLabel={false} size="sm" />
                  </td>
                  <td className={styles.td}>
                    <span
                      className={styles.ageCell}
                      style={{ color: item.inventoryAge > 90 ? '#b91c1c' : item.inventoryAge > 60 ? '#92400e' : '#374151' }}
                    >
                      {item.inventoryAge}d
                    </span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.valueCell}>{formatCurrency(item.currentValue)}</span>
                  </td>
                  <td className={styles.td}>
                    <span
                      className={styles.riskBadge}
                      style={{ background: rc.bg, color: rc.color, border: `1px solid ${rc.border}` }}
                    >
                      {item.riskLevel}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.demandTrend} style={{ color: tc.color }}>
                      {tc.label}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <button className={styles.actionBtn}>
                      {item.actionLabel} <ArrowRight size={11} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
