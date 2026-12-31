import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';
import { formatINR } from '../../utils/currency';

/**
 * RFQs as buyers actually submitted them.
 *
 * The prototype read RFQs out of the mock offers module, so an operator saw invented requests
 * from invented companies. This reads the platform's own RFQ table instead.
 */
export default function AdminRFQsPage() {
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchRFQs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getRFQs({ status: statusFilter, page, limit: 15 });
      if (res && res.success) {
        setRfqs(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotal(res.total || 0);
      }
    } catch (err) {
      setError(err.message || 'Could not load RFQs from the server.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchRFQs();
  }, [fetchRFQs]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rfqs;
    return rfqs.filter((rfq) =>
      [rfq.id, rfq.inventoryItem?.productName, rfq.inventoryItem?.title, rfq.inventoryItem?.category, rfq.buyer?.name, rfq.seller?.name, rfq.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [rfqs, search]);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Requests for Quotation</h1>
          <p className={styles.pageSubtitle}>
            Buyer demand as submitted on the platform. Nothing on this page is estimated.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={fetchRFQs}>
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
                placeholder="Filter this page by buyer, category or status"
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
              aria-label="Filter by RFQ status"
            >
              <option value="">All statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under review</option>
              <option value="NEGOTIATING">Negotiating</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            {total} request{total === 1 ? '' : 's'} on the platform
          </span>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>{error}</div>
        )}

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Request</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Quantity</th>
                <th>Asked price</th>
                <th>Status</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>Loading RFQs...</td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    {rfqs.length === 0
                      ? 'No buyer has submitted an RFQ on the platform yet.'
                      : 'No RFQs on this page match that filter.'}
                  </td>
                </tr>
              ) : (
                visible.map((rfq) => (
                  <tr key={rfq.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>
                        {rfq.inventoryItem?.productName || rfq.inventoryItem?.title || 'Listing not recorded'}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>{rfq.id}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#334155' }}>{rfq.buyer?.name || 'Unknown buyer'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{rfq.buyer?.email || ''}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#334155' }}>{rfq.seller?.name || 'Unknown seller'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{rfq.seller?.email || ''}</div>
                    </td>
                    <td style={{ fontSize: 12, color: '#475569' }}>{rfq.quantity ?? 'Not set'}</td>
                    <td style={{ fontSize: 12, color: '#475569' }}>
                      {rfq.requestedPrice === null || rfq.requestedPrice === undefined
                        ? 'Not set'
                        : `₹${formatINR(rfq.requestedPrice)}`}
                    </td>
                    <td>
                      <span className={`${styles.badge} ${rfq.status === 'SUBMITTED' || rfq.status === 'NEGOTIATING' ? styles.badgeInfo : styles.badgeNeutral}`}>
                        {rfq.status || 'UNKNOWN'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {rfq.createdAt ? formatDate(rfq.createdAt) : 'N/A'}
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
