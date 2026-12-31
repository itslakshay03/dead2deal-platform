import React, { useState, useEffect, useCallback } from 'react';
import { Search, Users, RefreshCw, ShoppingCart, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

export default function AdminBuyersPage() {
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBuyers, setTotalBuyers] = useState(0);

  const fetchBuyers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getBuyers({
        search,
        status: statusFilter,
        page,
        limit: 15,
      });
      if (res && res.success) {
        setBuyers(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotalBuyers(res.total || 0);
      }
    } catch (err) {
      console.error('Failed to load buyers:', err);
      setError(err.message || 'Failed to load buyers from server');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    fetchBuyers();
  }, [fetchBuyers]);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Buyer Operations &amp; Accounts</h1>
          <p className={styles.pageSubtitle}>
            Monitor active corporate buyers, RFQ submission activity, and order fulfillment volumes.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={fetchBuyers}
            title="Refresh buyers list"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      <div className={styles.card}>
        {/* Filter toolbar */}
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search buyer name, email, company..."
                className={styles.searchInput}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <div style={{ fontSize: 13, color: '#64748b' }}>
            Total Buyers: <strong>{totalBuyers}</strong>
          </div>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>
            {error}
          </div>
        )}

        {/* Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Buyer</th>
                <th>Company / GST</th>
                <th>Status</th>
                <th>RFQ Activity</th>
                <th>Order Volume</th>
                <th>Registered</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    Loading buyers data...
                  </td>
                </tr>
              ) : buyers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No buyers found matching the criteria.
                  </td>
                </tr>
              ) : (
                buyers.map((buyer) => (
                  <tr key={buyer.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{buyer.name || 'Unnamed Buyer'}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{buyer.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#334155' }}>
                        {buyer.company?.name || buyer.company?.companyName || 'Individual / Unregistered'}
                      </div>
                      {buyer.company?.gstin && (
                        <div style={{ fontSize: 11, color: '#64748b' }}>GSTIN: {buyer.company.gstin}</div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          buyer.status === 'ACTIVE' ? styles.statusActive : styles.statusSuspended
                        }`}
                      >
                        {buyer.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FileText size={14} color="#64748b" />
                        <span style={{ fontWeight: 600 }}>{buyer.rfqCount || 0}</span>
                        <span style={{ fontSize: 12, color: '#64748b' }}>RFQs</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ShoppingCart size={14} color="#64748b" />
                        <span style={{ fontWeight: 600 }}>{buyer.orderCount || 0}</span>
                        <span style={{ fontSize: 12, color: '#64748b' }}>Orders</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {buyer.createdAt ? formatDate(buyer.createdAt) : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px' }}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`${styles.btn} ${styles.btnSecondary}`}
            >
              Previous
            </button>
            <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, color: '#64748b' }}>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`${styles.btn} ${styles.btnSecondary}`}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
