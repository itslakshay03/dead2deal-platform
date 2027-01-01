import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal, X, Sparkles, Clock, CheckCircle2, TrendingUp
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import FilterPanel from '../../components/ui/FilterPanel';
import ProductCard from '../../components/ui/ProductCard';
import ProductCardSkeleton from '../../components/ui/ProductCardSkeleton';
import { SAMPLE_DATA_NOTICE } from '../../config/sampleData';
import SortDropdown from '../../components/ui/SortDropdown';
import { fetchMarketplaceProducts } from '../../services/marketplaceService';
import styles from './MarketplacePage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useAuth } from '../../context/AuthContext';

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
      <h2 className={styles.emptyTitle}>No listings match your filters</h2>
      <p className={styles.emptyDesc}>
        Try broadening your search keywords or clearing some filters to discover more industrial inventory.
      </p>
      <button className={styles.emptyClearBtn} onClick={onClear} type="button">
        Clear All Filters
      </button>
    </div>
  );
}

const PAGE_SIZE = 24;

// Every filter lives in the address bar, so a reload or a shared link lands on the same view.
// The words people put in a link: ?q= is what a search box usually sends, and the platform only
// read ?search=, so a shared search link landed on an unfiltered marketplace.
const CONDITION_LABELS = {
  NEW_UNUSED: 'New / Unused',
  OPEN_BOX: 'Open Box',
  USED: 'Used',
  REFURBISHED: 'Refurbished',
};

const list = (value) => String(value || '').split(',').map((v) => v.trim()).filter(Boolean);

function filtersFromParams(params) {
  const category = params.get('category') || '';
  const condition = params.get('condition') || '';
  return {
    ...DEFAULT_FILTERS,
    search: params.get('search') || params.get('q') || '',
    categories: list(params.get('categories')).length ? list(params.get('categories')) : (category ? [category] : []),
    conditions: list(params.get('conditions')).length ? list(params.get('conditions')) : (condition ? [condition] : []),
    verifiedOnly: String(params.get('verifiedOnly') || '') === 'true',
    location: params.get('location') || DEFAULT_FILTERS.location,
    minPrice: params.get('minPrice') ?? DEFAULT_FILTERS.minPrice,
    maxPrice: params.get('maxPrice') ?? DEFAULT_FILTERS.maxPrice,
    minQty: params.get('minQuantity') ?? DEFAULT_FILTERS.minQty,
    maxQty: params.get('maxQuantity') ?? DEFAULT_FILTERS.maxQty,
  };
}

/* ── Main Marketplace Page ─────────────────────────────────── */
export default function MarketplacePage() {
  const { user } = useAuth();
  usePageMeta({
    title: 'Marketplace — surplus and dead stock lots | Dead2Deal',
    description: 'Browse live surplus lots from verified and unverified sellers across India: machinery, metals, chemicals, packaging, electricals and more.',
  });
  const [searchParams, setSearchParams] = useSearchParams();

  // ── State ──
  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const [appliedFilters, setAppliedFilters] = useState(() => filtersFromParams(searchParams));
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'relevance');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState(null);

  const [page, setPage] = useState(() => Number(searchParams.get('page')) || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  // The list comes from the platform, one page at a time, with the filters applied there rather
  // than over whatever happened to load.
  useEffect(() => {
    let cancelled = false;
    setLoadingProducts(true);
    const params = {
      search: appliedFilters.search || undefined,
      // Every selected value goes to the server, not just the first: picking two categories used to
      // send one and quietly show the smaller result.
      categories: appliedFilters.categories?.length ? appliedFilters.categories.join(',') : undefined,
      conditions: appliedFilters.conditions?.length ? appliedFilters.conditions.join(',') : undefined,
      // The dropdown value is the city the listing stores; the old code sent "Bengaluru, KA",
      // which matched no row, so all twelve location options returned nothing.
      location: appliedFilters.location && appliedFilters.location !== 'All India' ? appliedFilters.location : undefined,
      verifiedOnly: appliedFilters.verifiedOnly ? 'true' : undefined,
      minPrice: appliedFilters.minPrice !== '' ? appliedFilters.minPrice : undefined,
      maxPrice: appliedFilters.maxPrice !== '' ? appliedFilters.maxPrice : undefined,
      minQuantity: appliedFilters.minQty !== '' ? appliedFilters.minQty : undefined,
      maxQuantity: appliedFilters.maxQty !== '' ? appliedFilters.maxQty : undefined,
      sort: activeTab === 'recent' ? 'newest' : sortBy,
      page,
      limit: PAGE_SIZE,
    };
    fetchMarketplaceProducts(params)
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setProductsError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setProducts([]);
        setTotal(0);
        setTotalPages(1);
        setProductsError(err?.message || 'Could not load listings.');
      })
      .finally(() => { if (!cancelled) setLoadingProducts(false); });
    return () => { cancelled = true; };
  }, [appliedFilters, sortBy, activeTab, page]);

  // The filters, the sort and the page live in the address bar, so a reload or a shared link
  // lands on the same view.
  useEffect(() => {
    const next = new URLSearchParams();
    if (appliedFilters.search) next.set('search', appliedFilters.search);
    // Multi-select filters and the verified-only switch are part of the view: leaving them out of
    // the address bar meant a reload silently dropped them.
    if (appliedFilters.categories?.length) next.set('categories', appliedFilters.categories.join(','));
    if (appliedFilters.location && appliedFilters.location !== 'All India') next.set('location', appliedFilters.location);
    if (appliedFilters.conditions?.length) next.set('conditions', appliedFilters.conditions.join(','));
    if (appliedFilters.verifiedOnly) next.set('verifiedOnly', 'true');
    if (appliedFilters.minPrice !== '') next.set('minPrice', appliedFilters.minPrice);
    if (appliedFilters.maxPrice !== '') next.set('maxPrice', appliedFilters.maxPrice);
    if (appliedFilters.minQty !== '') next.set('minQuantity', appliedFilters.minQty);
    if (appliedFilters.maxQty !== '') next.set('maxQuantity', appliedFilters.maxQty);
    if (sortBy && sortBy !== 'relevance') next.set('sort', sortBy);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [appliedFilters, sortBy, page, setSearchParams]);
  // Update when URL search params change
  useEffect(() => {
    // ?q= is what a search box usually sends. Reading only ?search here meant this effect saw an
    // empty search on a ?q= link and cleared the filter the page had just picked up.
    const search = searchParams.get('search') || searchParams.get('q') || '';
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

  // The server already applied the filters, the sort and the page.
  const displayProducts = products;

  // Per-category totals are not in the list response, so the panel shows no counts rather than
  // a count of just the rows on this page.
  const categoryCounts = {};

  // Preview count (without applying)
  const previewCount = total;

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
        label: CONDITION_LABELS[cond] || cond,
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
          PROMINENT SEARCH & HERO HEADER
      ════════════════════════════════════════ */}
      {/* ════════════════════════════════════════
          MAIN CONTENT AREA
      ════════════════════════════════════════ */}
      {/* The page owned no landmark, so a screen reader had nothing to skip to. */}
      <main className={styles.mainContainer}>

        {/* ── LEFT: Filter Panel (desktop) ── */}
        <nav className={styles.filterCol} aria-label="Marketplace filters">
          <FilterPanel
            idPrefix="desktop-filters"
            filters={filters}
            onChange={handleFilterChange}
            onApply={handleFilterApply}
            onClear={handleClearAll}
            resultCount={loadingProducts ? undefined : previewCount}
            categoryCounts={categoryCounts}
          />
        </nav>

        {/* ── RIGHT: Results & Shelves ── */}
        <div className={styles.resultsCol}>

          {/* The page had no h1, which leaves screen readers and search engines without a
              page heading. It is visually hidden because the design shows the tabs instead. */}
          <h1 style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>Surplus inventory marketplace</h1>
          {/* ── Section Shelves / Tabs ── */}
          <div className={styles.shelvesTabs}>
            <button
              type="button"
              className={`${styles.shelfTab} ${activeTab === 'all' ? styles.shelfTabActive : ''}`}
              onClick={() => { setActiveTab('all'); setPage(1); }}
            >
              All Listings
            </button>
            <button
              type="button"
              className={`${styles.shelfTab} ${activeTab === 'recent' ? styles.shelfTabActive : ''}`}
              onClick={() => { setActiveTab('recent'); setPage(1); }}
            >
              <Clock size={14} />
              Recently Added
            </button>
          </div>

          {/* ── Results Toolbar ── */}
          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              {/* The empty state below already says nothing matched; printing "Showing 0 of 0
                  listings" above it said the same thing twice, in two different ways. */}
              <span className={styles.resultCount}>
                {loadingProducts && total === 0
                  ? 'Loading listings…'
                  : displayProducts.length === 0
                    ? ''
                    : <>Showing <strong>{displayProducts.length.toLocaleString('en-IN')}</strong> of {total.toLocaleString('en-IN')} listing{total !== 1 ? 's' : ''}</>}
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

          {/* Shown to the operator only: a buyer should not read that the catalogue is sample
              data. The flag itself stays so the demo can be switched off in one place. */}
          {SAMPLE_DATA_NOTICE.enabled && String(user?.rawRole || user?.role || '').toLowerCase() === 'admin' && (
            <p
              style={{
                margin: '0 0 10px',
                fontSize: 12,
                lineHeight: 1.5,
                color: '#6b7280',
              }}
            >
              {SAMPLE_DATA_NOTICE.marketplace}
            </p>
          )}

          {/* ── Product Listings Grid ── */}
          {loadingProducts ? (
            <div
              className={styles.productGrid}
              role="region"
              aria-busy="true"
              aria-label="Loading listings"
              style={{ marginTop: '8px' }}
            >
              {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : productsError ? (
            <div style={{ padding: '28px 24px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14, color: '#92400e', maxWidth: 640 }}>
              <p style={{ margin: 0, fontWeight: 700 }}>Listings cannot load right now</p>
              <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5 }}>
                The marketplace reads live listings from the platform, and the platform is not answering.
                Nothing is shown here rather than a sample catalogue, so nothing you see is invented.
              </p>
            </div>
          ) : displayProducts.length > 0 ? (
            <div className={styles.productGrid} role="region" aria-label="Product listings">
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

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, padding: '28px 0' }}>
              <button
                type="button"
                className={styles.clearFiltersBtn || undefined}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
              >
                Previous
              </button>
              <span style={{ fontSize: 13, color: '#64748b' }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
              >
                Next
              </button>
            </div>
          )}

        </div>
      </main>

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
      {/* Rendered only while it is open: a second copy of every filter control sat in the page
          (and in the accessibility tree) on desktop, where the drawer is never shown. */}
      {filterDrawerOpen && (
      <div
        className={`${styles.filterDrawer} ${styles.drawerOpen}`}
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
            idPrefix="drawer-filters"
            filters={filters}
            onChange={handleFilterChange}
            onApply={(f) => { handleFilterApply(f); setFilterDrawerOpen(false); }}
            onClear={handleClearAll}
            resultCount={loadingProducts ? undefined : previewCount}
            categoryCounts={categoryCounts}
          />
        </div>
      </div>
      )}

    </div>
  );
}
