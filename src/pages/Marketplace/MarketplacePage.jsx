import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal, X, Sparkles, Clock, CheckCircle2, TrendingUp
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import FilterPanel from '../../components/ui/FilterPanel';
import ProductCard from '../../components/ui/ProductCard';
import SortDropdown from '../../components/ui/SortDropdown';
import { sortProducts } from '../../data/products';
import { applyFilters, fetchMarketplaceProducts } from '../../services/marketplaceService';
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
        Try broadening your search keywords or clearing some filters to discover more industrial inventory.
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
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingProducts(true);
    fetchMarketplaceProducts()
      .then((list) => {
        if (cancelled) return;
        setProducts(list);
        setProductsError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setProducts([]);
        setProductsError(err?.message || 'Could not load listings.');
      })
      .finally(() => { if (!cancelled) setLoadingProducts(false); });
    return () => { cancelled = true; };
  }, []);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'featured' | 'recent' | 'recommended'

  // Update when URL search params change
  useEffect(() => {
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    if (search !== appliedFilters.search || (category && !appliedFilters.categories.includes(category))) {
      const updated = {
        ...appliedFilters,
        search,
        categories: category ? [category] : appliedFilters.categories,
      };
      setFilters(updated);
      setAppliedFilters(updated);
    }
  }, [searchParams]);

  // ── Base filtered products ──
  const baseFiltered = useMemo(
    () => applyFilters(products, appliedFilters),
    [products, appliedFilters]
  );

  // ── Apply active tab shelf logic ──
  const displayProducts = useMemo(() => {
    let result = [...baseFiltered];

    if (activeTab === 'featured') {
      result = result.filter(p => p.featured);
    } else if (activeTab === 'recent') {
      result.sort((a, b) => new Date(b.listedOn) - new Date(a.listedOn));
    } else if (activeTab === 'recommended') {
      // Simple marketplace logic: Verified sellers and mint/unused conditions
      result = result.filter(p => p.condition === 'New / Unused' || p.condition === 'Open Box');
    }

    return sortProducts(result, sortBy);
  }, [baseFiltered, activeTab, sortBy]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const product of products) {
      if (!product.category) continue;
      counts[product.category] = (counts[product.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  // Preview count (without applying)
  const previewCount = useMemo(
    () => applyFilters(products, filters).length,
    [products, filters]
  );

  // Counts for tabs
  const tabCounts = useMemo(() => {
    return {
      all: baseFiltered.length,
      featured: baseFiltered.filter(p => p.featured).length,
      recent: baseFiltered.length,
      recommended: baseFiltered.filter(p => p.condition === 'New / Unused' || p.condition === 'Open Box').length,
    };
  }, [baseFiltered]);

  // ── Handle filter apply ──
  const handleFilterApply = useCallback((newFilters) => {
    setAppliedFilters(newFilters);
    setFilterDrawerOpen(false);
  }, []);

  // ── Handle filter change ──
  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters);
  }, []);

  // ── Clear all ──
  const handleClearAll = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setActiveTab('all');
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
          setFilters(f); setAppliedFilters(f);
          setSearchParams(appliedFilters.categories.length ? { category: appliedFilters.categories[0] } : {});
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
          setSearchParams(appliedFilters.search ? { search: appliedFilters.search } : {});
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
  }, [appliedFilters, setSearchParams]);

  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />

      {/* ════════════════════════════════════════
          PROMINENT SEARCH & HERO HEADER
      ════════════════════════════════════════ */}
      {/* ════════════════════════════════════════
          MAIN CONTENT AREA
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
            categoryCounts={categoryCounts}
          />
        </div>

        {/* ── RIGHT: Results & Shelves ── */}
        <div className={styles.resultsCol}>

          {/* ── Section Shelves / Tabs ── */}
          <div className={styles.shelvesTabs}>
            <button
              type="button"
              className={`${styles.shelfTab} ${activeTab === 'all' ? styles.shelfTabActive : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Listings
              <span className={styles.shelfCount}>{tabCounts.all}</span>
            </button>
            <button
              type="button"
              className={`${styles.shelfTab} ${activeTab === 'featured' ? styles.shelfTabActive : ''}`}
              onClick={() => setActiveTab('featured')}
            >
              <Sparkles size={14} className={styles.tabIconGold} />
              Featured Deals
              <span className={styles.shelfCount}>{tabCounts.featured}</span>
            </button>
            <button
              type="button"
              className={`${styles.shelfTab} ${activeTab === 'recent' ? styles.shelfTabActive : ''}`}
              onClick={() => setActiveTab('recent')}
            >
              <Clock size={14} />
              Recently Added
            </button>
            <button
              type="button"
              className={`${styles.shelfTab} ${activeTab === 'recommended' ? styles.shelfTabActive : ''}`}
              onClick={() => setActiveTab('recommended')}
            >
              <CheckCircle2 size={14} className={styles.tabIconGreen} />
              Recommended (Unused Lots)
              <span className={styles.shelfCount}>{tabCounts.recommended}</span>
            </button>
          </div>

          {/* ── Results Toolbar ── */}
          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <span className={styles.resultCount}>
                Showing <strong>{displayProducts.length.toLocaleString('en-IN')}</strong> listing{displayProducts.length !== 1 ? 's' : ''}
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

            <div className={styles.toolbarRight}>
              <button
                className={styles.mobileFilterBtn}
                onClick={() => setFilterDrawerOpen(true)}
                type="button"
                aria-label="Open filters"
              >
                <SlidersHorizontal size={15} />
                Filters
                {activePills.length > 0 && (
                  <span className={styles.mobileFilterCount}>{activePills.length}</span>
                )}
              </button>
              <SortDropdown value={sortBy} onChange={setSortBy} />
            </div>
          </div>

          {/* ── Product Listings Grid ── */}
          {loadingProducts ? (
            <p style={{ padding: '32px 0', color: '#6b7280' }}>Loading listings...</p>
          ) : productsError ? (
            <div style={{ padding: '28px 24px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14, color: '#92400e', maxWidth: 640 }}>
              <p style={{ margin: 0, fontWeight: 700 }}>Listings cannot load right now</p>
              <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5 }}>
                The marketplace reads live listings from the platform, and the platform is not answering.
                Nothing is shown here rather than a sample catalogue, so nothing you see is invented.
              </p>
            </div>
          ) : displayProducts.length > 0 ? (
            <div className={styles.productGrid} aria-label="Product listings">
              {displayProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="anim-fadeInUp"
                  style={{ animationDelay: `${Math.min(index * 35, 350)}ms` }}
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
          <span className={styles.drawerTitle}>Refine Listings</span>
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
            categoryCounts={categoryCounts}
          />
        </div>
      </div>

    </div>
  );
}
