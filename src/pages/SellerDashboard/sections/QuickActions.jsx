import React from 'react';
import { Plus, AlertTriangle, Users, MessageSquare, BarChart3, Package } from 'lucide-react';
import styles from './QuickActions.module.css';

const ACTIONS = [
  {
    id: 'qa-add-inventory',
    icon: Plus,
    label: 'Add Inventory',
    desc: 'List new dead stock',
    color: '#059669',
    bg: '#ecfdf5',
    border: '#bbf7d0',
    primary: true,
  },
  {
    id: 'qa-at-risk',
    icon: AlertTriangle,
    label: 'Review At-Risk',
    desc: '5 items need attention',
    color: '#d97706',
    bg: '#fef3c7',
    border: '#fde68a',
  },
  {
    id: 'qa-buyer-demand',
    icon: Users,
    label: 'Buyer Demand',
    desc: 'View demand signals',
    color: '#0284c7',
    bg: '#e0f2fe',
    border: '#bae6fd',
  },
  {
    id: 'qa-rfqs',
    icon: MessageSquare,
    label: 'Review RFQs',
    desc: '14 pending responses',
    color: '#7c3aed',
    bg: '#ede9fe',
    border: '#ddd6fe',
  },
  {
    id: 'qa-analytics',
    icon: BarChart3,
    label: 'Recovery Analytics',
    desc: 'Performance insights',
    color: '#0a1628',
    bg: '#f3f4f6',
    border: '#e5e7eb',
  },
];

export default function QuickActions() {
  return (
    <div className={styles.row}>
      {ACTIONS.map(({ id, icon: Icon, label, desc, color, bg, border, primary }) => (
        <button
          key={id}
          id={id}
          className={`${styles.actionCard} ${primary ? styles.primary : ''}`}
          style={{ '--color': color, '--bg': bg, '--border': border }}
        >
          <div className={styles.iconWrap}>
            <Icon size={18} style={{ color }} />
          </div>
          <div className={styles.textWrap}>
            <span className={styles.label}>{label}</span>
            <span className={styles.desc}>{desc}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
