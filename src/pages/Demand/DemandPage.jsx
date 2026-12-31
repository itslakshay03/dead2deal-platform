import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Package, Truck, CheckCircle2, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import {
  matchInventoryToDemand,
} from '../../data/buyerMatching';
import {
  saveDemandRequirement, loadDemandRequirements, DEMAND_TEMPLATE,
} from '../../data/buyers';
import RFQModal from '../../components/ui/RFQModal';
import styles from './DemandPage.module.css';

/* ── constants ── */
const CONDITIONS = ['All', 'New / Unused', 'Open Box', 'Used', 'Refurbished'];

const CATEGORIES = [
  'Industrial Machinery',
  'Electrical & Electronics',
  'Chemicals & Polymers',
  'Metals & Raw Materials',
  'Furniture & Office Equipment',
  'IT Equipment',
  'Automotive Components',
  'Packaging Materials',
  'Construction & Infrastructure',
  'Pharmaceuticals',
  'Textiles & Apparel',
  'Food & Beverages',
  'Other',
];

const LOCATIONS = [
  'Pan India', 'Delhi NCR', 'Mumbai', 'Bengaluru', 'Hyderabad',
  'Ahmedabad', 'Pune', 'Chennai', 'Noida', 'Chandigarh',
];

const LOADING_STEPS = [
  'Analyzing your requirements…',
  'Searching available inventory…',
  'Computing commercial match scores…',
  'Sorting recommendations…',
];

const fmtINR = n =>
  n >= 100000
    ? `₹${(n / 100000).toFixed(1)}L`
    : `₹${Number(n).toLocaleString('en-IN')}`;

/* ── Result card ── */
function ResultCard({ item, matchScore, reasons, onRFQ }) {
  const [showWhy, setShowWhy] = useState(false);
  const scoreColor = matchScore >= 80 ? '#059669' : matchScore >= 60 ? '#d97706' : '#9ca3af';

  return (
    <div className={styles.resultCard}>
      <img
        src={item.images?.[0] || 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=600&q=80'}
        alt={item.title}
        className={styles.resultImg}
        width={600}
        height={160}
        loading="lazy"
        decoding="async"
        onError={e => { e.target.src = 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=600&q=80'; }}
      />
      <div className={styles.resultBody}>
        <div className={styles.resultHeader}>
          <div>
            <p className={styles.resultTitle}>{item.title}</p>
            <span className={styles.condBadge}>
              <CheckCircle2 size={9} /> {item.condition}
            </span>
          </div>
          <div className={styles.matchScoreBadge}>
            <span className={styles.matchNum} style={{ color: scoreColor }}>{matchScore}%</span>
            <span className={styles.matchLabel}>Commercial<br/>Match</span>
          </div>
        </div>

        <div className={styles.resultMeta}>
          <div className={styles.resultMetaRow}>
            <Package size={12} />
            <span>{item.sellerName} · {item.quantity} units available</span>
          </div>
          <div className={styles.resultMetaRow}>
            <MapPin size={12} />
            <span>{item.location}</span>
          </div>
          <div className={styles.resultMetaRow}>
            <Truck size={12} />
            <span>SKU: {item.sku}</span>
          </div>
        </div>

        <div className={styles.priceRow}>
          <span className={styles.priceValue}>{fmtINR(item.pricePerUnit)} / unit</span>
          <span className={styles.ageBadge}>{item.ageInDays} days old</span>
        </div>

        {/* Why match */}
        {reasons?.length > 0 && (
          <div>
            <button
              className={styles.whyMatchToggle}
              onClick={() => setShowWhy(s => !s)}
            >
              Why this matches {showWhy ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {showWhy && (
              <ul className={styles.whyMatchList}>
                {reasons.slice(0, 4).map((r, i) => (
                  <li key={i} className={styles.whyMatchItem}>
                    <CheckCircle2 size={11} className={styles.whyCheck} /> {r}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className={styles.cardActions}>
          <Link
            to={`/marketplace/${item.id}`}
            className={styles.btnView}
            id={`demand-view-${item.id}`}
          >
            View Listing
          </Link>
          <button
            className={styles.btnRFQ}
            onClick={() => onRFQ(item)}
            id={`demand-rfq-${item.id}`}
          >
            Send RFQ
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function DemandPage() {
  const [form, setForm] = useState({ ...DEMAND_TEMPLATE });
  const [sortBy, setSortBy] = useState('match');
  const [loading, setLoading] = useState(false);
  const [loadStep, setLoadStep] = useState(0);
  const [results, setResults] = useState(null);
  const [matchError, setMatchError] = useState(null);
  const [savedMessage, setSavedMessage] = useState(false);
  const [rfqTarget, setRfqTarget] = useState(null);

  // Restore last search from localStorage on mount
  useEffect(() => {
    const saved = loadDemandRequirements();
    if (saved.length > 0) {
      const last = saved[0];
      setForm({ ...DEMAND_TEMPLATE, ...last, id: null, createdAt: null });
    }
  }, []);

  const handleChange = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const handleReset = () => {
    setForm({ ...DEMAND_TEMPLATE });
    setResults(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setLoadStep(0);
    setResults(null);

    // Persist demand requirement
    saveDemandRequirement(form);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);

    // Mock loading sequence
    let step = 0;
    const iv = setInterval(() => {
      step++;
      if (step >= LOADING_STEPS.length) {
        clearInterval(iv);
        // Match against the platform's real listings. The page used to match a local demo
        // catalogue, so a buyer saw matches for stock nobody was selling.
        fetchMarketplaceProducts({ limit: 100 })
          .then(({ products }) => {
            const inventory = products.map((product) => ({
              id: product.id,
              title: product.title,
              sku: product.sku || '',
              category: product.category,
              subcategory: product.subcategory || '',
              brand: product.brand || '',
              condition: product.condition,
              quantity: Number(product.quantity) || 0,
              pricePerUnit: Number(product.pricePerUnit) || 0,
              location: product.location?.display || 'India',
              ageInDays: product.ageInDays || 0,
              sellerId: product.sellerId,
              sellerName: product.seller?.company || product.seller?.name || '',
              images: product.images || [],
            }));
            setResults(matchInventoryToDemand(form, inventory));
          })
          .catch((err) => {
            setResults([]);
            setMatchError(err?.message || 'Live listings could not be loaded, so no matches can be shown.');
          })
          .finally(() => setLoading(false));
      } else {
        setLoadStep(step);
      }
    }, 500);
  };

  // Sort results
  const sortedResults = results ? [...results].sort((a, b) => {
    if (sortBy === 'match') return b.matchScore - a.matchScore;
    if (sortBy === 'price_asc') return a.inventory.pricePerUnit - b.inventory.pricePerUnit;
    if (sortBy === 'price_desc') return b.inventory.pricePerUnit - a.inventory.pricePerUnit;
    if (sortBy === 'age') return a.inventory.ageInDays - b.inventory.ageInDays;
    if (sortBy === 'qty') return b.inventory.quantity - a.inventory.quantity;
    return 0;
  }) : null;

  // RFQ product adapter
  const toRFQProduct = inv => ({
    id: inv.id,
    title: inv.title,
    images: inv.images || [],
    pricePerUnit: inv.pricePerUnit,
    moq: 1,
    condition: inv.condition,
    quantity: inv.quantity,
    seller: inv.sellerName,
  });

  return (
    <div className={styles.page}>
      <PublicNavbar />
      <div className={styles.pageContent}>

        {/* Header */}
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>Demand Discovery</h1>
          <p className={styles.pageSubtitle}>
            Find inventory that matches what your business needs. Enter your requirements and discover relevant listings.
          </p>
        </div>

        {/* Search form */}
        <form className={styles.searchCard} onSubmit={handleSubmit} noValidate>
          <p className={styles.searchCardTitle}>What are you looking for?</p>

          <div className={styles.formGrid}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-category">Product Category</label>
              <select
                id="demand-category"
                className={styles.select}
                value={form.productCategory}
                onChange={e => handleChange('productCategory', e.target.value)}
              >
                <option value="">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-qty">Required Quantity</label>
              <input
                id="demand-qty"
                type="number"
                className={styles.input}
                placeholder="e.g. 100"
                value={form.requiredQuantity}
                onChange={e => handleChange('requiredQuantity', e.target.value)}
                min="1"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-location">Preferred Location</label>
              <select
                id="demand-location"
                className={styles.select}
                value={form.preferredLocation}
                onChange={e => handleChange('preferredLocation', e.target.value)}
              >
                <option value="">Any Location</option>
                {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-price-min">Target Price Min (₹/unit)</label>
              <input
                id="demand-price-min"
                type="number"
                className={styles.input}
                placeholder="e.g. 80000"
                value={form.targetPriceMin}
                onChange={e => handleChange('targetPriceMin', e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-price-max">Target Price Max (₹/unit)</label>
              <input
                id="demand-price-max"
                type="number"
                className={styles.input}
                placeholder="e.g. 150000"
                value={form.targetPriceMax}
                onChange={e => handleChange('targetPriceMax', e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-required-by">Required By</label>
              <input
                id="demand-required-by"
                type="date"
                className={styles.input}
                value={form.requiredBy}
                onChange={e => handleChange('requiredBy', e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="demand-condition">Condition Preference</label>
              <select
                id="demand-condition"
                className={styles.select}
                value={form.conditionPreference}
                onChange={e => handleChange('conditionPreference', e.target.value)}
              >
                {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
              <label className={styles.label} htmlFor="demand-description">Product Description / Additional Requirements</label>
              <textarea
                id="demand-description"
                className={styles.textarea}
                rows={3}
                placeholder="Describe the product, specifications, certifications, or any special requirements…"
                value={form.additionalRequirements}
                onChange={e => handleChange('additionalRequirements', e.target.value)}
              />
            </div>
          </div>

          <div className={styles.formFooter}>
            {savedMessage && (
              <span className={styles.savedNote}>✓ Requirement saved to your account</span>
            )}
            <button type="button" className={styles.resetBtn} onClick={handleReset}>Reset</button>
            <button
              type="submit"
              className={styles.findBtn}
              disabled={loading}
              id="find-matching-inventory-btn"
            >
              {loading
                ? <><RefreshCw size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Searching…</>
                : <><Search size={15} /> Find Matching Inventory</>
              }
            </button>
          </div>
        </form>

        {/* Loading */}
        {loading && (
          <div className={styles.loadingState}>
            <div className={styles.loadingSpinner} />
            <p className={styles.loadingText}>{LOADING_STEPS[loadStep]}</p>
            <p className={styles.disclaimerNote}>Prototype matching logic — not a real-time market search</p>
          </div>
        )}

        {/* Results */}
        {!loading && sortedResults !== null && (
          <div className={styles.resultsSection}>
            <div className={styles.resultsHeader}>
              <div>
                <h2 className={styles.resultsTitle}>
                  Matching Inventory
                  {sortedResults.length > 0 && (
                    <span style={{ marginLeft: 10, fontSize: '1rem', fontWeight: 400, color: 'var(--color-gray-400)' }}>
                      ({sortedResults.length} results)
                    </span>
                  )}
                </h2>
                <p className={styles.resultsSub}>
                  Sorted by commercial match. Prototype results — not a real market feed.
                </p>
              </div>
              {sortedResults.length > 0 && (
                <div className={styles.controlsRow}>
                  <select
                    className={styles.sortSelect}
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    id="demand-sort"
                  >
                    <option value="match">Best Match</option>
                    <option value="price_asc">Lowest Price</option>
                    <option value="price_desc">Highest Price</option>
                    <option value="age">Newest Listing</option>
                    <option value="qty">Largest Quantity</option>
                  </select>
                </div>
              )}
            </div>

            {sortedResults.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>📦</span>
                <p className={styles.emptyTitle}>{matchError ? 'Live listings could not be loaded' : 'No matching inventory found'}</p>
                <p className={styles.emptyText}>
                  {matchError ? matchError : 'Try expanding your price range, location, quantity, or condition preference.'}
                </p>
                <button className={styles.emptyBtn} onClick={handleReset}>Modify Search</button>
              </div>
            ) : (
              <div className={styles.resultGrid}>
                {sortedResults.map(({ inventory: inv, matchScore, reasons }) => (
                  <ResultCard
                    key={inv.id}
                    item={inv}
                    matchScore={matchScore}
                    reasons={reasons}
                    onRFQ={i => setRfqTarget(toRFQProduct(i))}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* RFQ modal */}
      {rfqTarget && (
        <RFQModal
          isOpen={!!rfqTarget}
          onClose={() => setRfqTarget(null)}
          product={rfqTarget}
        />
      )}
    </div>
  );
}
