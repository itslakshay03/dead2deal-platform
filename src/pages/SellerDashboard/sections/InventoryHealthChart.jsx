import React from 'react';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { inventoryHealthData } from '../../../data/dashboard';
import styles from './InventoryHealthChart.module.css';

// NOTE: These labels describe inventory MOVEMENT/AGE/RISK, NOT physical condition grades.
// No A/B/C/D grading. Product condition is always seller-declared separately.

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className={styles.tooltip}>
        <p className={styles.tooltipLabel}>{item.label}</p>
        <p className={styles.tooltipValue}>{item.count} items ({item.value}%)</p>
        <p className={styles.tooltipDesc}>{item.description}</p>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ payload }) => (
  <ul className={styles.legend}>
    {payload?.map((entry, i) => {
      const item = inventoryHealthData[i];
      return (
        <li key={entry.value} className={styles.legendItem}>
          <span className={styles.legendDot} style={{ background: entry.color }} />
          <span className={styles.legendName}>{entry.value}</span>
          <span className={styles.legendCount}>{item?.count} items</span>
          <span className={styles.legendPct}>{item?.value}%</span>
        </li>
      );
    })}
  </ul>
);

export default function InventoryHealthChart() {
  const totalItems = inventoryHealthData.reduce((s, d) => s + d.count, 0);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>Inventory Health</h2>
          <p className={styles.cardSubtitle}>
            Distribution by inventory movement &amp; age
            <span className={styles.notGrade}> — Not a condition grade</span>
          </p>
        </div>
        <div className={styles.totalBadge}>
          <span className={styles.totalNum}>{totalItems}</span>
          <span className={styles.totalLabel}>Total Items</span>
        </div>
      </div>

      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={inventoryHealthData}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={3}
              strokeWidth={0}
            >
              {inventoryHealthData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend content={<CustomLegend />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Center label */}
        <div className={styles.centerLabel}>
          <span className={styles.centerNum}>{totalItems}</span>
          <span className={styles.centerText}>Items</span>
        </div>
      </div>

      {/* Category pills */}
      <div className={styles.pills}>
        {inventoryHealthData.map(item => (
          <div key={item.label} className={styles.pill}>
            <span className={styles.pillDot} style={{ background: item.color }} />
            <span className={styles.pillLabel}>{item.label}</span>
            <span className={styles.pillValue}>{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
