import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { SAMPLE_DATA_NOTICE } from '../../config/sampleData';
import { formatINR } from '../../utils/currency';

/**
 * Inventory moderation, read from the platform database.
 *
 * The prototype version loaded invented lots from a mock module and let an operator hide or
 * feature them locally. The real endpoint exists, so this page lists real listings and writes
 * the real status change (ACTIVE, DRAFT, SOLD, AT_RISK) through the API, which also writes an
 * audit log entry.
 */
const STATUSES = ['ACTIVE', 'DRAFT', 'AT_RISK', 'SOLD'];

export default function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [hsn, setHsn] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getInventory({ status: statusFilter, page, limit: 15 });
      if (res && res.success) {
        setItems(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotal(res.total || 0);
        setHsn(res.hsn || null);
      }
    } catch (err) {
      setError(err.message || 'Could not load inventory from the server.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) =>
      [item.productName, item.title, item.category, item.seller?.name, item.seller?.email]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [items, search]);

  const changeStatus = async (item, status) => {
    setBusyId(item.id);
    setNotice(null);
    try {
      await adminService.updateInventoryStatus(item.id, status);
      setNotice(`Listing moved to ${status}.`);
      await fetchItems();
    } catch (err) {
      setError(err.message || 'Could not change that listing.');
    } finally {
      setBusyId(null);
    }
  };

  const money = (value) =>
    value === null || value === undefined ? 'Not set' : `₹${formatINR(value)}`;

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Inventory &amp; Listing Moderation</h1>
          <p className={styles.pageSubtitle}>
            Listings as they exist in the platform database. Status changes are saved to the server
            and written to the audit log.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={fetchItems}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Filter this page by title, category or seller"
                className={styles.searchInput}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by listing status"
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            {total} listing{total === 1 ? '' : 's'} on the platform
          </span>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>{error}</div>
        )}
        {notice && (
          <div style={{ padding: '12px 16px', background: '#ecfdf5', color: '#047857', fontSize: 13 }}>{notice}</div>
        )}

        {hsn && hsn.withoutHsn > 0 && (
          <p style={{ margin: '0 0 10px', fontSize: 12.5, lineHeight: 1.5, color: '#92400e', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 12px' }}>
            {hsn.withoutHsn} of {hsn.total} listings have no HSN code - invoices for these listings will not show HSN/SAC.
            {' '}The seller sets it on the listing; nothing here can fill it in.
          </p>
        )}

        {SAMPLE_DATA_NOTICE.enabled && (
          <p style={{ margin: '0 0 10px', fontSize: 12, lineHeight: 1.5, color: '#64748b' }}>
            {SAMPLE_DATA_NOTICE.admin}
          </p>
        )}

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Listing</th>
                <th className={styles.colOptional}>Seller</th>
                <th className={styles.colOptional}>Category</th>
                <th>Price</th>
                <th className={styles.colOptional}>Quantity</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Change status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>Loading inventory...</td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    {items.length === 0
                      ? 'No listings have been created on the platform yet.'
                      : 'No listings on this page match that filter.'}
                  </td>
                </tr>
              ) : (
                visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.productName || item.title || 'Untitled listing'}</div>
                      <div className={styles.idLine} style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>{item.id}</div>
                    </td>
                    <td className={styles.colOptional}>
                      <div style={{ fontWeight: 500, color: '#334155' }}>{item.seller?.name || 'Unknown seller'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{item.seller?.email || ''}</div>
                    </td>
                    <td className={styles.colOptional} style={{ fontSize: 12, color: '#475569' }}>{item.category || 'Uncategorised'}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>{money(item.unitPrice ?? item.listingPrice)}</td>
                    <td className={styles.colOptional} style={{ fontSize: 12, color: '#475569' }}>{item.quantity ?? item.availableQuantity ?? 'Not set'}</td>
                    <td>
                      <span className={`${styles.badge} ${item.status === 'ACTIVE' ? styles.badgeSuccess : styles.badgeNeutral}`}>
                        {item.status || 'UNKNOWN'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <select
                        className={styles.selectBox}
                        value={item.status || ''}
                        disabled={busyId === item.id}
                        onChange={(e) => changeStatus(item, e.target.value)}
                        aria-label={`Change status for ${item.productName || item.title || item.id}`}
                      >
                        {/* The control shows the status the listing actually has. It used to
                            leave the current status out of the list, so the browser displayed
                            the first option instead and an ACTIVE listing read "DRAFT". */}
                        {[...new Set([item.status, ...STATUSES].filter(Boolean))].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className={`${styles.btn} ${styles.btnSecondary}`}>Previous</button>
            <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, color: '#64748b' }}>Page {page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className={`${styles.btn} ${styles.btnSecondary}`}>Next</button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
