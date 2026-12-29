import React, { useState, useMemo } from 'react';
import { Search, Filter, Eye, AlertCircle, CheckCircle, Ban, Package } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import ConfirmActionModal from './components/ConfirmActionModal';
import { loadInventory, updateInventoryItem } from '../../data/inventory';
import styles from './admin.module.css';

const CATEGORIES = [
  'All Categories',
  'Industrial Machinery',
  'Electrical & Electronics',
  'Metals & Raw Materials',
  'Chemicals & Polymers',
  'Packaging Materials',
  'Automotive Components',
];

const CONDITIONS = [
  'All Conditions',
  'New / Unused',
  'Open Box',
  'Used',
  'Refurbished',
];

const STATUSES = ['All Statuses', 'Active', 'At Risk', 'Draft', 'Sold', 'Suspended'];

export default function AdminInventoryPage() {
  const [items, setItems] = useState(loadInventory);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [conditionFilter, setConditionFilter] = useState('All Conditions');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemToConfirm, setItemToConfirm] = useState(null);
  const [confirmType, setConfirmType] = useState(null); // 'suspend' | 'activate'

  // Filtered inventory
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchSearch =
        (item.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (item.sellerName || item.sellerCompany || 'KSB India').toLowerCase().includes(search.toLowerCase()) ||
        (item.location || '').toLowerCase().includes(search.toLowerCase());

      const matchCategory =
        categoryFilter === 'All Categories' || item.category === categoryFilter;

      const matchCondition =
        conditionFilter === 'All Conditions' || item.condition === conditionFilter;

      const matchStatus =
        statusFilter === 'All Statuses' || (item.status || 'Active').toLowerCase() === statusFilter.toLowerCase();

      return matchSearch && matchCategory && matchCondition && matchStatus;
    });
  }, [items, search, categoryFilter, conditionFilter, statusFilter]);

  const handleOpenConfirm = (item, type) => {
    setItemToConfirm(item);
    setConfirmType(type);
  };

  const handleConfirmAction = () => {
    if (!itemToConfirm) return;
    const newStatus = confirmType === 'suspend' ? 'Suspended' : 'Active';
    const updated = updateInventoryItem(itemToConfirm.id, { status: newStatus });
    setItems(updated);
    if (selectedItem && selectedItem.id === itemToConfirm.id) {
      setSelectedItem(prev => ({ ...prev, status: newStatus }));
    }
    setItemToConfirm(null);
    setConfirmType(null);
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Platform Inventory Catalog</h1>
          <p className={styles.pageSubtitle}>
            Inspect all active industrial surplus listings across participating sellers with standardized condition terminology.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        {/* Filter toolbar */}
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            {/* Search */}
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search product, seller, city..."
                className={styles.searchInput}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Category Filter */}
            <select
              className={styles.selectBox}
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              aria-label="Filter by Category"
            >
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Condition Filter (Strictly New/Unused, Open Box, Used, Refurbished) */}
            <select
              className={styles.selectBox}
              value={conditionFilter}
              onChange={e => setConditionFilter(e.target.value)}
              aria-label="Filter by Condition"
            >
              {CONDITIONS.map(cond => (
                <option key={cond} value={cond}>{cond}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
            >
              {STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredItems.length}</strong> of {items.length} listings
          </span>
        </div>

        {/* Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product Title</th>
                <th>Seller</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Listing Value</th>
                <th>Condition</th>
                <th>Age</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No listings match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const qty = Number(item.quantity || item.qty || 1);
                  const price = Number(item.price || item.targetPrice || 100000);
                  const totalVal = qty * price;
                  const isSuspended = item.status === 'Suspended';

                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {item.image ? (
                            <img
                              src={item.image}
                              alt=""
                              style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover' }}
                            />
                          ) : (
                            <div style={{
                              width: 36, height: 36, borderRadius: 6,
                              backgroundColor: '#f1f5f9', display: 'flex',
                              alignItems: 'center', justifyContent: 'center'
                            }}>
                              <Package size={18} color="#64748b" />
                            </div>
                          )}
                          <div>
                            <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{item.title}</span>
                            <span style={{ fontSize: 11, color: '#64748b' }}>ID: {item.id}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 500, color: '#1e293b' }}>
                          {item.sellerCompany || 'KSB India Pvt. Ltd.'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                          {item.location || 'Noida, UP'}
                        </span>
                      </td>
                      <td>{item.category}</td>
                      <td style={{ fontWeight: 600 }}>{qty}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#059669' }}>
                          ₹{totalVal >= 10000000 ? `${(totalVal / 10000000).toFixed(2)}Cr` : `${(totalVal / 100000).toFixed(2)}L`}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                          @ ₹{price.toLocaleString('en-IN')}/unit
                        </span>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${
                          item.condition === 'New / Unused' ? styles.badgeSuccess :
                          item.condition === 'Open Box' ? styles.badgeInfo :
                          item.condition === 'Refurbished' ? styles.badgePurple : styles.badgeNeutral
                        }`}>
                          {item.condition}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>
                        {item.ageDays ? `${item.ageDays} days` : '42 days'}
                      </td>
                      <td>
                        <span className={`${styles.badge} ${
                          item.status === 'Active' ? styles.badgeSuccess :
                          item.status === 'At Risk' ? styles.badgeWarning :
                          item.status === 'Sold' ? styles.badgeInfo :
                          item.status === 'Suspended' ? styles.badgeDanger : styles.badgeNeutral
                        }`}>
                          {item.status || 'Active'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                            onClick={() => setSelectedItem(item)}
                            title="Inspect product listing"
                          >
                            <Eye size={12} /> Inspect
                          </button>
                          {isSuspended ? (
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`}
                              onClick={() => handleOpenConfirm(item, 'activate')}
                              title="Reactivate listing"
                            >
                              <CheckCircle size={12} /> Reactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                              onClick={() => handleOpenConfirm(item, 'suspend')}
                              title="Suspend / unpublish listing"
                            >
                              <Ban size={12} /> Delist
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>Platform Inventory Catalog • Real-time synchronization</span>
          <span style={{ color: '#059669', fontWeight: 600 }}>Zero letter-grade classifications enforced</span>
        </div>
      </div>

      {/* Item Detail Modal */}
      {selectedItem && (
        <div className={styles.modalBackdrop} onClick={() => setSelectedItem(null)} role="dialog" aria-modal="true">
          <div className={styles.modalDialog} style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>{selectedItem.title}</h2>
                <span style={{ fontSize: 12, color: '#64748b' }}>Catalog Item #{selectedItem.id}</span>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setSelectedItem(null)}>
                ✕
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.detailGrid} style={{ background: '#f8fafc', padding: 14, borderRadius: 8 }}>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Seller</span>
                  <span className={styles.detailValue}>{selectedItem.sellerCompany || 'KSB India Pvt. Ltd.'}</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Category</span>
                  <span className={styles.detailValue}>{selectedItem.category}</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Condition</span>
                  <span className={styles.detailValue}>{selectedItem.condition}</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Quantity Available</span>
                  <span className={styles.detailValue}>{selectedItem.quantity || selectedItem.qty} units</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Listed Price</span>
                  <span className={styles.detailValue}>₹{Number(selectedItem.price || 100000).toLocaleString('en-IN')}/unit</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Status</span>
                  <span className={styles.detailValue}>{selectedItem.status || 'Active'}</span>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 6 }}>
                  Technical Description
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
                  {selectedItem.description || 'Verified industrial surplus equipment listed by registered manufacturer. Fully compliant with OEM specifications.'}
                </p>
              </div>

              <div className={styles.disclaimerBox}>
                <span>🛡️</span>
                <span>Admin Moderation: Unpublishing a listing will immediately remove it from the public buyer marketplace search index.</span>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setSelectedItem(null)}>
                Close
              </button>
              {selectedItem.status === 'Suspended' ? (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSuccess}`}
                  onClick={() => {
                    handleOpenConfirm(selectedItem, 'activate');
                  }}
                >
                  Reactivate Listing
                </button>
              ) : (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnDanger}`}
                  onClick={() => {
                    handleOpenConfirm(selectedItem, 'suspend');
                  }}
                >
                  Suspend / Delist
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmActionModal
        isOpen={!!itemToConfirm}
        title={confirmType === 'suspend' ? 'Delist Marketplace Inventory' : 'Reactivate Inventory'}
        message={
          confirmType === 'suspend'
            ? `Are you sure you want to suspend and unpublish "${itemToConfirm?.title}"? Buyers will no longer be able to discover or place RFQs for this surplus.`
            : `Are you sure you want to reactivate "${itemToConfirm?.title}"? It will immediately return to active marketplace status.`
        }
        confirmLabel={confirmType === 'suspend' ? 'Yes, Delist Listing' : 'Yes, Reactivate'}
        isDanger={confirmType === 'suspend'}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          setItemToConfirm(null);
          setConfirmType(null);
        }}
      />
    </AdminLayout>
  );
}
