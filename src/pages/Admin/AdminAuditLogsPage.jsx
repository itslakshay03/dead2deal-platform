import React, { useState, useEffect, useCallback } from 'react';
import { Shield, RefreshCw, Filter, Clock, Activity, User } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getAuditLogs({
        action: actionFilter,
        entityType: entityFilter,
        page,
        limit: 15,
      });
      if (res && res.success) {
        setLogs(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotalLogs(res.total || 0);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
      setError(err.message || 'Failed to load audit logs from server');
    } finally {
      setLoading(false);
    }
  }, [actionFilter, entityFilter, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>System Audit &amp; Operations Log</h1>
          <p className={styles.pageSubtitle}>
            Immutable audit trail of administrator interventions, user suspensions, inventory moderation, and order status updates.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={fetchLogs}
            title="Refresh audit trail"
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
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Action Types</option>
              <option value="USER_SUSPENDED">USER_SUSPENDED</option>
              <option value="USER_REACTIVATED">USER_REACTIVATED</option>
              <option value="SELLER_SUSPENDED">SELLER_SUSPENDED</option>
              <option value="SELLER_REACTIVATED">SELLER_REACTIVATED</option>
              <option value="INVENTORY_STATUS_CHANGED">INVENTORY_STATUS_CHANGED</option>
              <option value="LISTING_PUBLISHED">LISTING_PUBLISHED</option>
              <option value="LISTING_UNPUBLISHED">LISTING_UNPUBLISHED</option>
              <option value="ORDER_STATUS_CHANGED">ORDER_STATUS_CHANGED</option>
              <option value="DISPUTE_RESOLVED">DISPUTE_RESOLVED</option>
            </select>

            <select
              className={styles.selectBox}
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Entity Types</option>
              <option value="USER">USER</option>
              <option value="SELLER">SELLER</option>
              <option value="INVENTORY_ITEM">INVENTORY_ITEM</option>
              <option value="ORDER">ORDER</option>
            </select>
          </div>

          <div style={{ fontSize: 13, color: '#64748b' }}>
            Total Audit Records: <strong>{totalLogs}</strong>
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
                <th>Timestamp</th>
                <th>Administrator</th>
                <th>Action</th>
                <th>Entity Target</th>
                <th>Entity ID</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    Loading audit events...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No audit records match the current filters.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                      {log.createdAt ? formatDateTime(log.createdAt) : 'N/A'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Shield size={14} color="#0284c7" />
                        <div>
                          <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13 }}>
                            {log.adminUser?.name || 'Platform Admin'}
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            {log.adminUser?.email || log.adminUserId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          background: log.action.includes('SUSPEND')
                            ? '#fee2e2'
                            : log.action.includes('ACTIVATE') || log.action.includes('PUBLISHED')
                            ? '#dcfce7'
                            : '#f1f5f9',
                          color: log.action.includes('SUSPEND')
                            ? '#dc2626'
                            : log.action.includes('ACTIVATE') || log.action.includes('PUBLISHED')
                            ? '#16a34a'
                            : '#334155',
                          border: '1px solid currentColor',
                        }}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: '#334155', fontSize: 12 }}>
                      {log.entityType}
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b' }}>
                      {log.entityId}
                    </td>
                    <td style={{ fontSize: 12, color: '#334155', maxWidth: 260 }}>
                      {log.metadata ? (
                        <code style={{ fontSize: 11, background: '#f8fafc', padding: '2px 4px', borderRadius: 3 }}>
                          {JSON.stringify(log.metadata)}
                        </code>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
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
