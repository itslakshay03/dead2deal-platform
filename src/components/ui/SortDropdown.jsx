import React from 'react';
import { ChevronDown } from 'lucide-react';
import styles from './SortDropdown.module.css';

const SORT_OPTIONS = [
  { value: 'relevance',  label: 'Relevance' },
  { value: 'price_asc',  label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'qty_desc',   label: 'Quantity: High to Low' },
  { value: 'recent',     label: 'Recently Listed' },
  { value: 'recovery',   label: 'Recovery Opportunity' },
];

export default function SortDropdown({ value, onChange }) {
  const selected = SORT_OPTIONS.find(o => o.value === value) || SORT_OPTIONS[0];

  return (
    <div className={styles.wrap}>
      <label htmlFor="sort-select" className={styles.label}>Sort by</label>
      <div className={styles.selectWrap}>
        <select
          id="sort-select"
          className={styles.select}
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-label="Sort listings"
        >
          {SORT_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <ChevronDown size={14} className={styles.chevron} aria-hidden="true" />
      </div>
    </div>
  );
}
