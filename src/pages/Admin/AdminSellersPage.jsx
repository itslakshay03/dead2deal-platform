import React, { useState, useEffect, useCallback } from 'react';
import { Search, Package, RefreshCw, CheckCircle, Ban, ShieldCheck, ShieldAlert } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import ConfirmActionModal from './components/ConfirmActionModal';
import adminService from '../../services/adminService';
import styles from './admin.module.css';

export default function AdminSellersPage() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSellers, setTotalSellers] = useState(0);

  // Confirmation state
  const [sellerToConfirm, setSellerToConfirm] = useState(null);
  const [confirmType, setConfirmType] = useState(null); // 'suspend' | 'activate'
  const [submitting, setSubmitting] = useState(false);

  const fetchSellers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getSellers({
        search,
        status: statusFilter,
        page,
        limit: 15,
      });
      if (res && res.success) {
        setSellers(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotalSellers(res.total || 0);
      }
    } catch (err) {
      console.error('Failed to load sellers:', err);
      setError(err.message || 'Failed to load sellers from server');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    fetchSellers();
  }, [fetchSellers]);

  const handleOpenConfirm = (seller, type) => {
    setSellerToConfirm(seller);
    setConfirmType(type);
  };

  const handleExecuteStatusChange = async () => {
    if (!sellerToConfirm) return;
    setSubmitting(true);
    const newStatus = confirmType === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await adminService.updateSellerStatus(sellerToConfirm.id, newStatus);
      // Refresh list
      await fetchSellers();
      setSellerToConfirm(null);
      setConfirmType(null);
    } catch (err) {
      alert(`Failed to update seller status: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Seller Operations &amp; Verification</h1>
          <p className={styles.pageSubtitle}>
            Oversee registered industrial suppliers, catalog listings, verification status, and account activity.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={fetchSellers}
            title="Refresh sellers list"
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
                placeholder="Search seller name, company, email, GST..."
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
            Total Sellers: <strong>{totalSellers}</strong>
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
                <th>Seller</th>
                <th>Company &amp; GST</th>
                <th>GST Status</th>
                <th>Payout account</th>
                <th>Account</th>
                <th>Listings</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    Loading sellers data...
                  </td>
                </tr>
              ) : sellers.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No sellers found matching the criteria.
                  </td>
                </tr>
              ) : (
                sellers.map((seller) => (
                  <tr key={seller.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{seller.name || 'Industrial Seller'}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{seller.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#334155' }}>
                        {seller.company?.name || seller.company?.companyName || 'Unregistered Entity'}
                      </div>
                      {seller.company?.gstin && (
                        <div style={{ fontSize: 11, color: '#64748b' }}>GSTIN: {seller.company.gstin}</div>
                      )}
                      {/* The GSTIN's state code and the company's typed state decide CGST/SGST against
                          IGST. When they disagree the invoice follows the GSTIN; the desk needs to see
                          that the record says two different things. */}
                      {seller.gstinStateMismatch && (
                        <div style={{ marginTop: 4, fontSize: 11, color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 6, padding: '3px 6px', display: 'inline-block' }}>
                          GSTIN is {seller.gstinStateMismatch.gstinState}, company state is {seller.gstinStateMismatch.companyState || 'not set'} - tax split uses the GSTIN
                        </div>
                      )}
                    </td>
                    <td>
                      {seller.company?.isVerified ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: 12, fontWeight: 600 }}>
                          <ShieldCheck size={14} /> Verified
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontSize: 12 }}>
                          <ShieldAlert size={14} /> Pending
                        </span>
                      )}
                    </td>
                    <td>
                      {seller.payout?.onFile ? (
                        <div>
                          <div style={{ fontWeight: 500, color: '#334155' }}>
                            {seller.payout.accountHolder || 'Name not recorded'}
                          </div>
                          {seller.payout.accountNumber && (
                            <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                              {seller.payout.accountNumber}
                              {seller.payout.ifsc ? ` \u00b7 ${seller.payout.ifsc}` : ''}
                            </div>
                          )}
                          {seller.payout.upiId && (
                            <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>UPI {seller.payout.upiId}</div>
                          )}
                        </div>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: '#92400e', background: '#fef3c7', borderRadius: 999, padding: '2px 8px' }}>
                          Not on file
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          seller.status === 'ACTIVE' ? styles.statusActive : styles.statusSuspended
                        }`}
                      >
                        {seller.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Package size={14} color="#64748b" />
                        <span style={{ fontWeight: 600 }}>{seller.inventoryCount || 0}</span>
                        <span style={{ fontSize: 12, color: '#64748b' }}>items</span>
                      </div>
                    </td>
                    <td>
                      {seller.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenConfirm(seller, 'suspend')}
                          style={{
                            padding: '4px 10px',
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fca5a5',
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenConfirm(seller, 'activate')}
                          style={{
                            padding: '4px 10px',
                            background: '#dcfce7',
                            color: '#15803d',
                            border: '1px solid #86efac',
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Reactivate
                        </button>
                      )}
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

      {/* Confirmation Modal */}
      {sellerToConfirm && (
        <ConfirmActionModal
          isOpen={Boolean(sellerToConfirm)}
          title={confirmType === 'suspend' ? 'Suspend Seller Account' : 'Reactivate Seller Account'}
          message={`Are you sure you want to ${
            confirmType === 'suspend' ? 'suspend' : 'reactivate'
          } the supplier "${sellerToConfirm.name}" (${sellerToConfirm.email})?`}
          actionLabel={confirmType === 'suspend' ? 'Suspend Account' : 'Reactivate Account'}
          actionType={confirmType === 'suspend' ? 'danger' : 'primary'}
          onConfirm={handleExecuteStatusChange}
          onCancel={() => {
            setSellerToConfirm(null);
            setConfirmType(null);
          }}
          isSubmitting={submitting}
        />
      )}
    </AdminLayout>
  );
}
