import React, { useState, useMemo } from 'react';
import { Search, Filter, Eye, AlertTriangle, CheckCircle, Clock, ShieldAlert } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import DisputeDetailModal from './components/DisputeDetailModal';
import { getAdminDisputes, updateDisputeStatus, addDisputeInternalNote } from '../../data/adminData';
import styles from './admin.module.css';

const STATUS_FILTERS = ['All Statuses', 'Open', 'Under Review', 'Resolved', 'Closed'];

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState(getAdminDisputes);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [selectedDispute, setSelectedDispute] = useState(null);

  const filteredDisputes = useMemo(() => {
    return disputes.filter(d => {
      const matchSearch =
        d.id.toLowerCase().includes(search.toLowerCase()) ||
        d.transactionId.toLowerCase().includes(search.toLowerCase()) ||
        d.buyer.company.toLowerCase().includes(search.toLowerCase()) ||
        d.seller.company.toLowerCase().includes(search.toLowerCase()) ||
        d.reason.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        statusFilter === 'All Statuses' || d.status.toLowerCase() === statusFilter.toLowerCase();

      return matchSearch && matchStatus;
    });
  }, [disputes, search, statusFilter]);

  const handleUpdateStatus = (disputeId, newStatus, resolutionNote) => {
    const updated = updateDisputeStatus(disputeId, newStatus, resolutionNote);
    setDisputes(updated);
    if (selectedDispute && selectedDispute.id === disputeId) {
      setSelectedDispute(updated.find(d => d.id === disputeId) || null);
    }
  };

  const handleAddNote = (disputeId, noteText) => {
    const updated = addDisputeInternalNote(disputeId, noteText);
    setDisputes(updated);
    if (selectedDispute && selectedDispute.id === disputeId) {
      setSelectedDispute(updated.find(d => d.id === disputeId) || null);
    }
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Disputes &amp; Claims Desk</h1>
          <p className={styles.pageSubtitle}>
            Mediate commercial disagreements, inspection damage claims, and escrow release settlements.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search dispute ID, order, party, reason..."
                className={styles.searchInput}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
            >
              {STATUS_FILTERS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredDisputes.length}</strong> cases
          </span>
        </div>

        {/* Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Dispute ID</th>
                <th>Order Ref</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Claim Reason</th>
                <th>Dispute Amount</th>
                <th>Priority</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDisputes.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No disputes match the current criteria.
                  </td>
                </tr>
              ) : (
                filteredDisputes.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f172a' }}>
                      {d.id}
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#475569' }}>
                      {d.transactionId}
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{d.buyer.name}</span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>{d.buyer.company}</span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{d.seller.name}</span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>{d.seller.company}</span>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <span style={{
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        overflow: 'hidden', fontSize: 12, color: '#334155'
                      }}>
                        {d.reason}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, color: '#dc2626' }}>
                        ₹{(d.amount / 100000).toFixed(2)}L
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${
                        d.priority === 'High' ? styles.badgeDanger :
                        d.priority === 'Medium' ? styles.badgeWarning : styles.badgeNeutral
                      }`}>
                        {d.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${
                        d.status === 'Resolved' ? styles.badgeSuccess :
                        d.status === 'Open' ? styles.badgeDanger :
                        d.status === 'Under Review' ? styles.badgeWarning : styles.badgeNeutral
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}
                        onClick={() => setSelectedDispute(d)}
                      >
                        <Eye size={12} /> Mediate
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>Dispute Resolution Protocol • Neutral Custody</span>
          <span style={{ color: '#dc2626', fontWeight: 600 }}>1 dispute actively locking escrow funds</span>
        </div>
      </div>

      <DisputeDetailModal
        dispute={selectedDispute}
        isOpen={!!selectedDispute}
        onClose={() => setSelectedDispute(null)}
        onUpdateStatus={handleUpdateStatus}
        onAddNote={handleAddNote}
      />
    </AdminLayout>
  );
}
