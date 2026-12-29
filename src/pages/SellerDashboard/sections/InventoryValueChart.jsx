import React, { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer
} from 'recharts';
import { inventoryValueTrend } from '../../../data/dashboard';
import styles from './InventoryValueChart.module.css';

const RANGES = ['Last 6 Months', 'Last 90 Days', 'Last 30 Days'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className={styles.tooltip}>
        <p className={styles.tooltipTitle}>{label}</p>
        {payload.map(p => (
          <p key={p.name} className={styles.tooltipRow}>
            <span className={styles.tooltipDot} style={{ background: p.color }} />
            <span>{p.name}:</span>
            <strong>₹{p.value}L</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function InventoryValueChart() {
  const [range, setRange] = useState(0);

  // Simulate range slicing
  const data = range === 2
    ? inventoryValueTrend.slice(-2)
    : range === 1
    ? inventoryValueTrend.slice(-4)
    : inventoryValueTrend;

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>Inventory Value Trend</h2>
          <p className={styles.cardSubtitle}>Total inventory, dead stock &amp; recovered value (₹ Lakhs)</p>
        </div>
        <div className={styles.rangeSelector} role="group" aria-label="Date range">
          {RANGES.map((r, i) => (
            <button
              key={r}
              className={`${styles.rangeBtn} ${range === i ? styles.rangeBtnActive : ''}`}
              onClick={() => setRange(i)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#0a1628" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#0a1628" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="gradDead" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#dc2626" stopOpacity={0.20} />
              <stop offset="95%" stopColor="#dc2626" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="gradRecovered" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#059669" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#059669" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => `₹${v}L`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }}
          />
          <Area
            type="monotone"
            dataKey="totalValue"
            name="Total Value"
            stroke="#0a1628"
            strokeWidth={2}
            fill="url(#gradTotal)"
          />
          <Area
            type="monotone"
            dataKey="deadStock"
            name="Dead Stock"
            stroke="#dc2626"
            strokeWidth={2}
            fill="url(#gradDead)"
          />
          <Area
            type="monotone"
            dataKey="recovered"
            name="Recovered"
            stroke="#059669"
            strokeWidth={2}
            fill="url(#gradRecovered)"
          />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
