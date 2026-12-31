import React, { useState, useEffect, useCallback } from 'react';
import { Search, RefreshCw, MessageSquare, DollarSign, Clock, ArrowRight } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';
import { formatINR } from '../../utils/currency';

export default function AdminOffersPage() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOffers, setTotalOffers] = useState(0);
  const [selectedOffer, setSelectedOffer] = useState(null);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getOffers({
        status: statusFilter,
        page,
        limit: 15,
      });
      if (res && res.success) {
        setOffers(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotalOffers(res.total || 0);
      }
    } catch (err) {
      console.error('Failed to load offers:', err);
      setError(err.message || 'Failed to load offers from server');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Offer &amp; Negotiation Monitoring</h1>
          <p className={styles.pageSubtitle}>
            Track real-time B2B pricing counters, concessions, deal margins, and dispute risks.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={fetchOffers}
            title="Refresh offers"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Negotiation States</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="COUNTER_OFFER">Counter Offer</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div style={{ fontSize: 13, color: '#64748b' }}>
            Total Offers Tracked: <strong>{totalOffers}</strong>
          </div>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>
            {error}
          </div>
        )}

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Offer ID</th>
                <th>RFQ / Product</th>
                <th>Sender / Actor</th>
                <th>Offered Price</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    Loading negotiations data...
                  </td>
                </tr>
              ) : offers.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No offers recorded.
                  </td>
                </tr>
              ) : (
                offers.map((offer) => (
                  <tr key={offer.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#0284c7' }}>
                      {offer.id.slice(0, 12)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>
                        {offer.rfq?.inventoryItem?.title || offer.rfq?.inventoryItem?.productName || 'B2B Listing'}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>RFQ: {offer.rfqId?.slice(0, 10)}</div>
                    </td>
                    <td>
                      <span style={{ textTransform: 'capitalize', fontWeight: 500, color: '#334155' }}>
                        {offer.actor || (offer.sender ? offer.sender.role?.toLowerCase() : 'Party')}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: '#0f172a' }}>
                      ₹{formatINR(offer.amount || 0)}
                    </td>
                    <td>
                      {Number(offer.quantity || 1).toLocaleString()} units
                    </td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          offer.status === 'ACCEPTED'
                            ? styles.statusActive
                            : offer.status === 'REJECTED'
                            ? styles.statusSuspended
                            : styles.statusReview
                        }`}
                      >
                        {offer.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {offer.createdAt ? formatDate(offer.createdAt) : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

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
