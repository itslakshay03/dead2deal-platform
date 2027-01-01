import React, { useState, useCallback } from 'react';
import { ChevronDown, ChevronUp, X, SlidersHorizontal } from 'lucide-react';
import { categories } from '../../data/categories';
import { LOCATION_OPTIONS, CONDITIONS } from '../../data/products';
import styles from './FilterPanel.module.css';

// The option's value is the enum the API stores; the label is what a person reads. Sending the
// label ("New / Unused") matched no row, so all four condition filters were dead.
const CONDITION_OPTIONS = [
  { value: 'NEW_UNUSED', label: CONDITIONS.NEW_UNUSED },
  { value: 'OPEN_BOX', label: CONDITIONS.OPEN_BOX },
  { value: 'USED', label: CONDITIONS.USED },
  { value: 'REFURBISHED', label: CONDITIONS.REFURBISHED },
];

function FilterSection({ title, children, defaultOpen = true, idPrefix = 'filters' }) {
  const [open, setOpen] = useState(defaultOpen);
  // The panel is rendered twice at phone width (sidebar and drawer). A fixed id gave the second
  // copy the first one's id, which axe reports as a duplicate and which pointed aria-controls at
  // the wrong body.
  const sectionId = `${idPrefix}-section-${title.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <div className={styles.section}>
      <button
        className={styles.sectionHeader}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls={sectionId}
        type="button"
      >
        <span className={styles.sectionTitle}>{title}</span>
        {open
          ? <ChevronUp size={15} className={styles.chevron} />
          : <ChevronDown size={15} className={styles.chevron} />
        }
      </button>
      {open && (
        <div id={sectionId} className={styles.sectionBody}>
          {children}
        </div>
      )}
    </div>
  );
}

export default function FilterPanel({ categoryCounts = null, filters, onChange, onApply, onClear, resultCount, idPrefix = 'filters' }) {
  // The panel is on screen twice on a phone (sidebar and drawer); identical ids made the second
  // copy point at the first one's labels and inputs.
  const pid = (name) => `${idPrefix}-${name}`;
  // Local state mirrors filters until Apply is clicked
  const [local, setLocal] = useState({ ...filters });
  const [showMoreCats, setShowMoreCats] = useState(false);

  const displayCats = showMoreCats ? categories : categories.slice(0, 6);

  const handleCategoryToggle = (catName) => {
    setLocal(prev => {
      const exists = prev.categories.includes(catName);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter(c => c !== catName)
          : [...prev.categories, catName],
      };
    });
  };

  const handleConditionToggle = (cond) => {
    setLocal(prev => {
      const exists = prev.conditions.includes(cond);
      return {
        ...prev,
        conditions: exists
          ? prev.conditions.filter(c => c !== cond)
          : [...prev.conditions, cond],
      };
    });
  };

  const handleField = (field, value) => {
    setLocal(prev => ({ ...prev, [field]: value }));
  };

  const handleApply = () => {
    onChange(local);
    onApply && onApply(local);
  };

  const handleClear = () => {
    const cleared = {
      search: '',
      categories: [],
      location: 'All India',
      minPrice: '',
      maxPrice: '',
      minQty: '',
      maxQty: '',
      conditions: [],
      verifiedOnly: false,
    };
    setLocal(cleared);
    onChange(cleared);
    onClear && onClear();
  };

  // Counts the choices made, not the groups they came from: two categories read as "1" before.
  const activeCount =
    local.categories.length +
    local.conditions.length +
    (local.location && local.location !== 'All India' ? 1 : 0) +
    (local.minPrice !== '' || local.maxPrice !== '' ? 1 : 0) +
    (local.minQty !== '' || local.maxQty !== '' ? 1 : 0) +
    (local.verifiedOnly ? 1 : 0);

  return (
    <aside className={styles.panel} aria-label="Inventory filters">
      {/* ── Header ── */}
      <div className={styles.panelHeader}>
        <div className={styles.headerLeft}>
          <SlidersHorizontal size={16} className={styles.filterIcon} />
          <span className={styles.panelTitle}>Filters</span>
          {activeCount > 0 && (
            <span className={styles.activeCount}>{activeCount}</span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            className={styles.clearAllBtn}
            onClick={handleClear}
            type="button"
            id={pid("clear-all")}
            aria-label="Clear all filters"
          >
            <X size={13} /> Clear All
          </button>
        )}
      </div>

      {/* ── Category ── */}
      <FilterSection title="Category" idPrefix={idPrefix}>
        <div className={styles.checkList}>
          {displayCats.map(cat => (
            <label key={cat.id} className={styles.checkItem} htmlFor={pid(`cat-${cat.id}`)}>
              <input
                id={pid(`cat-${cat.id}`)}
                type="checkbox"
                className={styles.checkbox}
                checked={local.categories.includes(cat.name)}
                onChange={() => handleCategoryToggle(cat.name)}
              />
              <span className={styles.checkLabel}>
                {cat.name}
                {categoryCounts && categoryCounts[cat.name] !== undefined && (
                  <span className={styles.checkCount}>({categoryCounts[cat.name].toLocaleString('en-IN')})</span>
                )}
              </span>
            </label>
          ))}
        </div>
        {categories.length > 6 && (
          <button
            className={styles.showMoreBtn}
            onClick={() => setShowMoreCats(v => !v)}
            type="button"
          >
            {showMoreCats ? '− Show Less' : `+ Show ${categories.length - 6} More`}
          </button>
        )}
      </FilterSection>

      {/* ── Location ── */}
      <FilterSection title="Location" idPrefix={idPrefix}>
        <select
          className={styles.select}
          value={local.location}
          onChange={e => handleField('location', e.target.value)}
          id={pid("location")}
          aria-label="Filter by location"
        >
          {LOCATION_OPTIONS.map((loc) => (
            <option key={loc.label} value={loc.value}>{loc.label}</option>
          ))}
        </select>
      </FilterSection>

      {/* ── Price Range ── */}
      <FilterSection title="Price Range (₹)" idPrefix={idPrefix}>
        <div className={styles.rangeRow}>
          <div className={styles.rangeInputWrap}>
            <span className={styles.rangePrefix}>₹</span>
            <input
              type="number"
              className={styles.rangeInput}
              placeholder="Min"
              value={local.minPrice}
              onChange={e => handleField('minPrice', e.target.value)}
              min="0"
              id={pid("min-price")}
              aria-label="Minimum price"
            />
          </div>
          <span className={styles.rangeSep}>—</span>
          <div className={styles.rangeInputWrap}>
            <span className={styles.rangePrefix}>₹</span>
            <input
              type="number"
              className={styles.rangeInput}
              placeholder="Max"
              value={local.maxPrice}
              onChange={e => handleField('maxPrice', e.target.value)}
              min="0"
              id={pid("max-price")}
              aria-label="Maximum price"
            />
          </div>
        </div>
      </FilterSection>

      {/* ── Quantity Range ── */}
      <FilterSection title="Quantity (units)" defaultOpen={false} idPrefix={idPrefix}>
        <div className={styles.rangeRow}>
          <input
            type="number"
            className={`${styles.rangeInput} ${styles.rangeInputFull}`}
            placeholder="Min"
            value={local.minQty}
            onChange={e => handleField('minQty', e.target.value)}
            min="0"
            id={pid("min-qty")}
            aria-label="Minimum quantity"
          />
          <span className={styles.rangeSep}>—</span>
          <input
            type="number"
            className={`${styles.rangeInput} ${styles.rangeInputFull}`}
            placeholder="Max"
            value={local.maxQty}
            onChange={e => handleField('maxQty', e.target.value)}
            min="0"
            id={pid("max-qty")}
            aria-label="Maximum quantity"
          />
        </div>
      </FilterSection>

      {/* ── Condition (Seller-Declared) ── */}
      <FilterSection title="Condition" idPrefix={idPrefix}>
        <p className={styles.conditionNote}>Seller-declared conditions only</p>
        <div className={styles.checkList}>
          {CONDITION_OPTIONS.map((cond) => (
            <label key={cond.value} className={styles.checkItem} htmlFor={pid(`cond-${cond.value}`)}>
              <input
                id={pid(`cond-${cond.value}`)}
                type="checkbox"
                className={styles.checkbox}
                checked={local.conditions.includes(cond.value)}
                onChange={() => handleConditionToggle(cond.value)}
              />
              <span className={styles.checkLabel}>{cond.label}</span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* ── Seller Type ── */}
      <FilterSection title="Seller Type" defaultOpen={false} idPrefix={idPrefix}>
        <label className={styles.checkItem} htmlFor={pid("verified-only")}>
          <input
            id={pid("verified-only")}
            type="checkbox"
            className={styles.checkbox}
            checked={local.verifiedOnly}
            onChange={e => handleField('verifiedOnly', e.target.checked)}
          />
          <span className={styles.checkLabel}>
            Verified Sellers Only
            <span className={styles.checkCount}>(KYC Verified)</span>
          </span>
        </label>
      </FilterSection>

      {/* ── Apply Button ── */}
      <div className={styles.applyWrap}>
        <button
          className={styles.applyBtn}
          onClick={handleApply}
          type="button"
          id={pid("apply")}
        >
          Apply Filters
          {activeCount > 0 && <span className={styles.applyCount}>({activeCount})</span>}
        </button>
        {resultCount !== undefined && resultCount > 0 && (
          <p className={styles.resultHint}>
            {resultCount} listing{resultCount !== 1 ? 's' : ''} match
          </p>
        )}
      </div>
    </aside>
  );
}
