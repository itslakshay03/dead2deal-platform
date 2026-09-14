import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, ShieldCheck, Package, ChevronRight } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import FilterPanel from '../../components/ui/FilterPanel';
import ProductCard from '../../components/ui/ProductCard';
import SortDropdown from '../../components/ui/SortDropdown';
import { filterProducts, sortProducts } from '../../data/products';
import { categories } from '../../data/categories';
import styles from './MarketplacePage.module.css';

/* ── Default filter state ──────────────────────────────────── */
const DEFAULT_FILTERS = {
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

/* ── Active Filter Pills ───────────────────────────────────── */
function ActiveFilterPill({ label, onRemove }) {
  return (
    <span className={styles.filterPill}>
      {label}
      <button
        className={styles.pillRemove}
        onClick={onRemove}
        aria-label={`Remove filter: ${label}`}
        type="button"
      >
        <X size={11} />
      </button>
    </span>
  );
}

/* ── Empty State ───────────────────────────────────────────── */
function EmptyState({ onClear }) {
  return (
    <div className={styles.emptyState} role="status" aria-live="polite">
      <div className={styles.emptyIcon}>📦</div>
      <h3 className={styles.emptyTitle}>No listings match your filters</h3>
      <p className={styles.emptyDesc}>
        Try broadening your search or clearing some filters to discover more inventory.
      </p>
      <button className={styles.emptyClearBtn} onClick={onClear} type="button">
        Clear All Filters
      </button>
    </div>
  );
}

/* ── Main Marketplace Page ─────────────────────────────────── */
export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // ── State ──
  const [filters, setFilters] = useState(() => {
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    return {
      ...DEFAULT_FILTERS,
      search,
      categories: category ? [category] : [],
    };
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [sortBy, setSortBy] = useState('relevance');
  const [searchInput, setSearchInput] = useState(filters.search);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  // ── Computed products ──
  const filteredProducts = useMemo(
    () => sortProducts(filterProducts(appliedFilters), sortBy),
    [appliedFilters, sortBy]
  );

  // Preview count (without applying)
  const previewCount = useMemo(
    () => filterProducts(filters).length,
    [filters]
  );

  // ── Handle search form ──
  const handleSearchSubmit = useCallback((e) => {
    e.preventDefault();
    const newFilters = { ...filters, search: searchInput };
    setFilters(newFilters);
    setAppliedFilters(newFilters);
    setSearchParams({ search: searchInput });
  }, [filters, searchInput, setSearchParams]);

  // ── Handle filter apply ──
  const handleFilterApply = useCallback((newFilters) => {
    setAppliedFilters(newFilters);
    setFilterDrawerOpen(false);
  }, []);

  // ── Handle filter change (local in FilterPanel) ──
  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters);
  }, []);

  // ── Clear all ──
  const handleClearAll = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setSearchParams({});
  }, [setSearchParams]);

  // ── Build active pills ──
  const activePills = useMemo(() => {
    const pills = [];
    if (appliedFilters.search) {
      pills.push({
        key: 'search',
        label: `"${appliedFilters.search}"`,
        remove: () => {
          const f = { ...appliedFilters, search: '' };
          setFilters(f); setAppliedFilters(f); setSearchInput('');
        },
      });
    }
    appliedFilters.categories.forEach(cat => {
      pills.push({
        key: `cat-${cat}`,
        label: cat,
        remove: () => {
          const f = { ...appliedFilters, categories: appliedFilters.categories.filter(c => c !== cat) };
          setFilters(f); setAppliedFilters(f);
        },
      });
    });
    if (appliedFilters.location && appliedFilters.location !== 'All India') {
      pills.push({
        key: 'location',
        label: appliedFilters.location,
        remove: () => {
          const f = { ...appliedFilters, location: 'All India' };
          setFilters(f); setAppliedFilters(f);
        },
      });
    }
    appliedFilters.conditions.forEach(cond => {
      pills.push({
        key: `cond-${cond}`,
        label: cond,
        remove: () => {
          const f = { ...appliedFilters, conditions: appliedFilters.conditions.filter(c => c !== cond) };
          setFilters(f); setAppliedFilters(f);
        },
      });
    });
    if (appliedFilters.minPrice || appliedFilters.maxPrice) {
      const label = `₹${appliedFilters.minPrice || '0'} — ₹${appliedFilters.maxPrice || '∞'}`;
      pills.push({
        key: 'price',
        label,
        remove: () => {
          const f = { ...appliedFilters, minPrice: '', maxPrice: '' };
          setFilters(f); setAppliedFilters(f);
        },
      });
    }
    if (appliedFilters.verifiedOnly) {
      pills.push({
        key: 'verified',
        label: 'Verified Sellers Only',
        remove: () => {
          const f = { ...appliedFilters, verifiedOnly: false };
          setFilters(f); setAppliedFilters(f);
        },
      });
    }
    return pills;
  }, [appliedFilters]);

  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />

      {/* ════════════════════════════════════════
          PAGE HEADER
      ════════════════════════════════════════ */}
      <div className={styles.pageHeader}>
        <div className={styles.headerContainer}>
          {/* Breadcrumb */}
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <a href="/" className={styles.breadcrumbLink}>Home</a>
            <ChevronRight size={13} className={styles.breadcrumbSep} />
            <span className={styles.breadcrumbCurrent}>Browse Dead Stock</span>
          </nav>

          <div className={styles.headerContent}>
            <div>
              <h1 className={styles.pageTitle}>Browse Dead Stock</h1>
              <p className={styles.pageSubtitle}>
                Discover verified B2B surplus inventory across India.{' '}
                <span className={styles.listingsBold}>
                  {filteredProducts.length} listing{filteredProducts.length !== 1 ? 's' : ''}
                </span>{' '}
                from KYC-verified businesses.
              </p>
            </div>

            {/* Trust strip */}
            <div className={styles.trustStrip}>
              <span className={styles.trustItem}>
                <ShieldCheck size={14} />
                KYC Verified Sellers
              </span>
              <span className={styles.trustItem}>
                <Package size={14} />
                Seller-Declared Conditions
              </span>
            </div>
          </div>

          {/* Mobile search + filter trigger */}
          <div className={styles.mobileControls}>
            <form className={styles.mobileSearch} onSubmit={handleSearchSubmit}>
              <input
                type="text"
                className={styles.mobileSearchInput}
                placeholder="Search products, brands, categories..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                aria-label="Search inventory"
              />
              <button type="submit" className={styles.mobileSearchBtn} aria-label="Search">
                <Search size={16} />
              </button>
            </form>
            <button
              className={styles.mobileFilterBtn}
              onClick={() => setFilterDrawerOpen(true)}
              type="button"
              aria-label="Open filters"
            >
              <SlidersHorizontal size={16} />
              Filters
              {activePills.length > 0 && (
                <span className={styles.mobileFilterCount}>{activePills.length}</span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════
          MAIN CONTENT
      ════════════════════════════════════════ */}
      <div className={styles.mainContainer}>

        {/* ── LEFT: Filter Panel (desktop) ── */}
        <div className={styles.filterCol}>
          <FilterPanel
            filters={filters}
            onChange={handleFilterChange}
            onApply={handleFilterApply}
            onClear={handleClearAll}
            resultCount={previewCount}
          />
        </div>

        {/* ── RIGHT: Results ── */}
        <div className={styles.resultsCol}>

          {/* Results toolbar */}
          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <span className={styles.resultCount}>
                <strong>{filteredProducts.length.toLocaleString('en-IN')}</strong>
                {' '}listing{filteredProducts.length !== 1 ? 's' : ''} found
              </span>
              {/* Active filter pills */}
              {activePills.length > 0 && (
                <div className={styles.pillsRow} role="list" aria-label="Active filters">
                  {activePills.map(pill => (
                    <ActiveFilterPill
                      key={pill.key}
                      label={pill.label}
                      onRemove={pill.remove}
                    />
                  ))}
                  <button
                    className={styles.clearAllPill}
                    onClick={handleClearAll}
                    type="button"
                  >
                    Clear All
                  </button>
                </div>
              )}
            </div>
            <SortDropdown value={sortBy} onChange={setSortBy} />
          </div>

          {/* Product Grid */}
          {filteredProducts.length > 0 ? (
            <div className={styles.productGrid} aria-label="Product listings">
              {filteredProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="anim-fadeInUp"
                  style={{ animationDelay: `${Math.min(index * 40, 400)}ms` }}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState onClear={handleClearAll} />
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════
          MOBILE FILTER DRAWER
      ════════════════════════════════════════ */}
      {filterDrawerOpen && (
        <div
          className={styles.drawerOverlay}
          onClick={() => setFilterDrawerOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={`${styles.filterDrawer} ${filterDrawerOpen ? styles.drawerOpen : ''}`}
        role="dialog"
        aria-label="Inventory filters"
        aria-modal="true"
      >
        <div className={styles.drawerHeader}>
          <span className={styles.drawerTitle}>Filters</span>
          <button
            className={styles.drawerClose}
            onClick={() => setFilterDrawerOpen(false)}
            aria-label="Close filters"
            type="button"
          >
            <X size={20} />
          </button>
        </div>
        <div className={styles.drawerBody}>
          <FilterPanel
            filters={filters}
            onChange={handleFilterChange}
            onApply={(f) => { handleFilterApply(f); setFilterDrawerOpen(false); }}
            onClear={handleClearAll}
            resultCount={previewCount}
          />
        </div>
      </div>

      <Footer />
    </div>
  );
}
