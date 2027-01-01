import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Package } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import {
  INVENTORY_STATUS, INVENTORY_CATEGORIES,
  mapApiInventoryItem, LABEL_STATUS_TO_API,
} from '../../data/inventory';
import {
  getInventory,
  updateInventoryStatus,
  deleteInventoryItem as apiDeleteInventoryItem,
} from '../../services/inventoryService';
import { loadOffers } from '../../data/offers';
import styles from './Inventory.module.css';

/* ── Helpers ── */
const fmt = (n) => {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)   return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
};

const totalValue = (item) => (item.pricePerUnit || 0) * (item.quantity || 0);

const ageClass = (days) => {
  if (days >= 90)  return styles.ageRisk;
  if (days >= 60)  return styles.ageMedium;
  return '';
};

const statusClass = {
  [INVENTORY_STATUS.ACTIVE]:  styles.statusActive,
  [INVENTORY_STATUS.DRAFT]:   styles.statusDraft,
  [INVENTORY_STATUS.AT_RISK]: styles.statusAtRisk,
  [INVENTORY_STATUS.SOLD]:    styles.statusSold,
};

const recoveryClass = {
  High:   styles.recoveryHigh,
  Medium: styles.recoveryMedium,
  Low:    styles.recoveryLow,
};

/* ── Summary card ── */
function SummaryCard({ label, value, valueClass }) {
  return (
    <div className={styles.summaryCard}>
      <p className={styles.summaryLabel}>{label}</p>
      <p className={`${styles.summaryValue} ${valueClass || ''}`}>{value}</p>
    </div>
  );
}

/* ── Main page ── */
export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [pendingArchive, setPendingArchive] = useState(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [search,    setSearch]    = useState('');
  const [statusFilter, setStatus]    = useState('All');
  const [condFilter,   setCond]      = useState('All');
  const [catFilter,    setCat]       = useState('All');
  const [ageFilter,    setAge]       = useState('All');
  const [sortBy,       setSort]      = useState('Newest');

  // Listings come from the API, so a listing saved from the form shows up here.
  const load = useCallback(async () => {
    try {
      const res = await getInventory({ limit: 100 });
      setInventory((res.items || []).map(mapApiInventoryItem));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message || 'Your listings could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  /* ── Summary stats ── */
  const stats = useMemo(() => ({
    total:   inventory.length,
    active:  inventory.filter(i => i.status === INVENTORY_STATUS.ACTIVE).length,
    atRisk:  inventory.filter(i => i.status === INVENTORY_STATUS.AT_RISK).length,
    drafts:  inventory.filter(i => i.status === INVENTORY_STATUS.DRAFT).length,
    sold:    inventory.filter(i => i.status === INVENTORY_STATUS.SOLD).length,
  }), [inventory]);

  /* ── Filtered + sorted ── */
  const visible = useMemo(() => {
    let items = [...inventory];

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(i =>
        i.title.toLowerCase().includes(q) ||
        (i.sku || '').toLowerCase().includes(q) ||
        (i.category || '').toLowerCase().includes(q)
      );
    }

    // Status
    if (statusFilter !== 'All') items = items.filter(i => i.status === statusFilter);

    // Condition
    if (condFilter !== 'All') items = items.filter(i => i.condition === condFilter);

    // Category
    if (catFilter !== 'All') items = items.filter(i => i.category === catFilter);

    // Age
    if (ageFilter !== 'All') {
      items = items.filter(i => {
        const d = i.ageInDays || 0;
        if (ageFilter === '<30')    return d < 30;
        if (ageFilter === '30-90')  return d >= 30 && d < 90;
        if (ageFilter === '90-180') return d >= 90 && d < 180;
        if (ageFilter === '180+')   return d >= 180;
        return true;
      });
    }

    // Sort
    switch (sortBy) {
      case 'Oldest':         items.sort((a,b) => (a.ageInDays||0) - (b.ageInDays||0)); break;
      case 'Newest':         items.sort((a,b) => new Date(b.listedOn||0) - new Date(a.listedOn||0)); break;
      case 'Highest Value':  items.sort((a,b) => totalValue(b) - totalValue(a)); break;
      case 'Lowest Value':   items.sort((a,b) => totalValue(a) - totalValue(b)); break;
      case 'Highest Qty':    items.sort((a,b) => (b.quantity||0) - (a.quantity||0)); break;
      case 'Highest Risk':   items.sort((a,b) => (b.ageInDays||0) - (a.ageInDays||0)); break;
      default: break;
    }

    return items;
  }, [inventory, search, statusFilter, condFilter, catFilter, ageFilter, sortBy]);

  const offers = useMemo(() => loadOffers(), []);

  const getOffersCount = (item) => {
    return offers.filter(o =>
      o.productId === item.productId ||
      o.productId === item.id ||
      (o.productTitle && item.title && o.productTitle.toLowerCase() === item.title.toLowerCase())
    ).length;
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateInventoryStatus(id, LABEL_STATUS_TO_API[newStatus] || newStatus);
      await load();
    } catch (err) {
      setLoadError(err.message || 'The status could not be changed.');
    }
  };

  const handleDelete = async (id) => {
    // A window.confirm is suppressed in embedded browsers, which made this button look dead.
    // The label says "Delete" because that is what happens to a listing with no orders: the row
    // is removed, and there is no undo. A listing with orders is moved to Draft instead, and the
    // notice below says so. Calling it "Archive" promised a state that does not exist.
    if (pendingArchive !== id) {
      setPendingArchive(id);
      setNotice('Delete removes this listing for good; it cannot be undone. A listing with orders is moved to Draft instead, so its order history survives.');
      return;
    }
    setPendingArchive(null);
    setLoadError('');
    try {
      await apiDeleteInventoryItem(id);
      await load();
      return;
    } catch (err) {
      const message = err?.message || '';
      // A listing that already has orders cannot be deleted, and the seller does not care about
      // the difference: archiving means "take it off the marketplace". So fall back to Draft and
      // say what happened.
      if (/cannot be deleted|order/i.test(message)) {
        try {
          await updateInventoryStatus(id, 'DRAFT');
          await load();
          setNotice('Listing moved to Draft, so it is off the marketplace. Its order history stays intact.');
          return;
        } catch (err2) {
          setLoadError(err2?.message || 'The listing could not be archived.');
          return;
        }
      }
      setLoadError(message || 'The listing could not be removed.');
    }
  };

  const actionLabel = (item) => {
    if (item.status === INVENTORY_STATUS.DRAFT) return 'Continue Editing';
    if (item.status === INVENTORY_STATUS.SOLD)  return 'View Details';
    return 'View Listing';
  };

  return (
    <DashboardLayout>
      <div className={styles.pageWrap}>

        {notice && (
          <div role="status" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: 13.5 }}>
            {notice}
          </div>
        )}

        {loadError && (
          <div role="alert" style={{
            background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
            borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14,
          }}>
            {loadError}
          </div>
        )}

        {/* Header */}
        <div className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <h1 className={styles.pageTitle}>Inventory</h1>
            <p className={styles.pageSubtitle}>Manage your excess inventory and track recovery opportunities.</p>
          </div>
          <div className={styles.headerActions}>
            <Link to="/inventory/new" className={styles.addBtn} id="add-inventory-btn">
              <Plus size={16} /> Add Inventory
            </Link>
          </div>
        </div>

        {/* Summary row */}
        <div className={styles.summaryRow}>
          <SummaryCard label="Total Items"    value={stats.total} />
          <SummaryCard label="Active"         value={stats.active} />
          <SummaryCard label="Drafts"         value={stats.drafts}  valueClass={styles.summaryValueDraft} />
          <SummaryCard label="At Risk"        value={stats.atRisk}  valueClass={styles.summaryValueRisk} />
          <SummaryCard label="Sold"           value={stats.sold}    valueClass={styles.summaryValueSold} />
        </div>

        {/* Controls */}
        <div className={styles.controlsRow}>
          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              id="inventory-search"
              type="text"
              className={styles.searchInput}
              aria-label="Search inventory" 
              placeholder="Search products, SKUs or categories…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select id="filter-status" aria-label="Filter by status"    className={styles.filterSelect} value={statusFilter} onChange={e => setStatus(e.target.value)}>
            <option>All</option>
            <option>{INVENTORY_STATUS.ACTIVE}</option>
            <option>{INVENTORY_STATUS.DRAFT}</option>
            <option>{INVENTORY_STATUS.AT_RISK}</option>
            <option>{INVENTORY_STATUS.SOLD}</option>
          </select>

          <select id="filter-condition" aria-label="Filter by condition" className={styles.filterSelect} value={condFilter} onChange={e => setCond(e.target.value)}>
            <option>All</option>
            <option>New / Unused</option>
            <option>Open Box</option>
            <option>Used</option>
            <option>Refurbished</option>
          </select>

          <select id="filter-category" aria-label="Filter by category"  className={styles.filterSelect} value={catFilter} onChange={e => setCat(e.target.value)}>
            <option>All</option>
            {INVENTORY_CATEGORIES.slice(0,8).map(c => <option key={c}>{c}</option>)}
          </select>

          <select id="filter-age" aria-label="Filter by stock age"       className={styles.filterSelect} value={ageFilter} onChange={e => setAge(e.target.value)}>
            <option value="All">All Ages</option>
            <option value="<30">&lt;30 days</option>
            <option value="30-90">30–90 days</option>
            <option value="90-180">90–180 days</option>
            <option value="180+">180+ days</option>
          </select>

          <select id="sort-by" aria-label="Sort listings"          className={styles.filterSelect} value={sortBy} onChange={e => setSort(e.target.value)}>
            <option>Newest</option>
            <option>Oldest</option>
            <option>Highest Value</option>
            <option>Lowest Value</option>
            <option>Highest Qty</option>
            <option>Highest Risk</option>
          </select>
        </div>

        {/* Table */}
        <div className={styles.tableWrap}>
          <div className={styles.tableHeader}>
            <p className={styles.tableTitle}>Inventory List</p>
            <span className={styles.tableCount}>
              {visible.length} of {inventory.length} items
              <span style={{ display: 'block', fontWeight: 400, fontSize: 12, color: '#64748b' }}>
                Draft takes a listing off the marketplace and keeps its order history; set it back to Active to publish again.
              </span>
            </span>
          </div>

          {visible.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>📦</span>
              <h3 className={styles.emptyTitle}>No inventory found</h3>
              <p className={styles.emptyText}>
                {inventory.length === 0
                  ? 'List your excess inventory to start recovering value.'
                  : 'No items match your current filters. Try clearing some filters.'}
              </p>
              {inventory.length === 0 && (
                <Link to="/inventory/new" className={styles.addBtn}>
                  <Plus size={15} /> Add Inventory
                </Link>
              )}
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Value</th>
                  <th>Condition</th>
                  <th>Age</th>
                  <th>Status</th>
                  <th>Recovery</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className={styles.productCell}>
                        <span className={styles.productName}>{item.title}</span>
                        <span className={styles.productSku}>{item.sku || '—'}</span>
                      </div>
                    </td>
                    <td>{item.quantity?.toLocaleString()} {item.unit}</td>
                    <td className={styles.valueCell}>{fmt(totalValue(item))}</td>
                    <td>
                      <span className={styles.conditionBadge}>{item.condition}</span>
                    </td>
                    <td>
                      <span className={`${styles.ageBadge} ${ageClass(item.ageInDays)}`}>
                        {item.ageInDays}d
                      </span>
                    </td>
                    <td>
                      <select
                        className={styles.statusSelect}
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                        title="Click to change status"
                        aria-label={`Change status for ${item.name || item.sku || 'this listing'}`}
                      >
                        {/* Draft is the platform's archive: it takes the listing off the
                            marketplace, keeps its order history and is reversible by setting it
                            back to Active. Naming it here is what makes that discoverable. */}
                        <option value={INVENTORY_STATUS.ACTIVE}>Active (live)</option>
                        <option value={INVENTORY_STATUS.AT_RISK}>At risk</option>
                        <option value={INVENTORY_STATUS.DRAFT}>Draft (off the market)</option>
                        <option value={INVENTORY_STATUS.SOLD}>Sold</option>
                      </select>
                    </td>
                    <td>
                      <span className={recoveryClass[item.recoveryOpportunity] || ''}>
                        {item.recoveryOpportunity || '—'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        {/* "View Listing" must open the public listing, not the edit form. The public
                            route is keyed by the inventory item, so it works even when the row has no
                            separate product id; a draft still goes to the editor. */}
                        {item.status === INVENTORY_STATUS.DRAFT ? (
                          <Link to={`/inventory/edit/${item.id}`} className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}>
                            {actionLabel(item)}
                          </Link>
                        ) : (
                          <Link to={`/marketplace/${item.productId || item.id}`} className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}>
                            {actionLabel(item)}
                          </Link>
                        )}
                        <Link
                          to={`/inventory/edit/${item.id}`}
                          className={styles.actionBtn}
                          id={`edit-inv-${item.id}`}
                          title="Edit inventory listing"
                        >
                          Edit
                        </Link>
                        {getOffersCount(item) > 0 && (
                          <Link
                            to="/offers"
                            className={`${styles.actionBtn} ${styles.actionBtnOffers}`}
                            title="View incoming RFQs & Offers"
                          >
                            Offers ({getOffersCount(item)})
                          </Link>
                        )}
                        {pendingArchive === item.id ? (
                          <>
                            <button
                              className={`${styles.actionBtn} ${styles.actionBtnDelete}`}
                              onClick={() => handleDelete(item.id)}
                              title="Delete this listing permanently"
                            >
                              Yes, delete permanently
                            </button>
                            <button
                              className={styles.actionBtn}
                              onClick={() => setPendingArchive(null)}
                              title="Keep this listing"
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <button
                            className={`${styles.actionBtn} ${styles.actionBtnDelete}`}
                            onClick={() => handleDelete(item.id)}
                            title="Delete this listing permanently"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}
