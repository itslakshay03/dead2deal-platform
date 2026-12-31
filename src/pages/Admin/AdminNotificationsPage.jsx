import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, RefreshCw, Bell } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

/**
 * Notifications as the platform recorded them.
 *
 * The prototype kept a list in localStorage that an operator could mark read; that was a mock
 * of a feature that does not exist, so nothing here writes. When notification preferences and
 * delivery are built, this page gets the controls.
 */
export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getNotifications({ page, limit: 20 });
      if (res && res.success) {
        setNotifications(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotal(res.total || 0);
      }
    } catch (err) {
      setError(err.message || 'Could not load notifications from the server.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return notifications;
    return notifications.filter((n) =>
      [n.title, n.message, n.body, n.type, n.user?.email]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [notifications, search]);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Notifications</h1>
          <p className={styles.pageSubtitle}>
            Every notification the platform has recorded, newest first. This page is read-only.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={fetchNotifications}>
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
                placeholder="Filter this page by recipient, title or type"
                className={styles.searchInput}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          {/* While the first page is in flight the count is unknown, not zero. */}
          <span style={{ fontSize: 13, color: '#64748b' }}>
            {loading ? 'Loading…' : `${total} notification${total === 1 ? '' : 's'} recorded`}
          </span>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>{error}</div>
        )}

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Notification</th>
                <th>Recipient</th>
                <th>Type</th>
                <th>Read</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>Loading notifications...</td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    {notifications.length === 0
                      ? 'No notifications have been recorded on the platform yet.'
                      : 'No notifications on this page match that filter.'}
                  </td>
                </tr>
              ) : (
                visible.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: '#0f172a' }}>
                        <Bell size={13} color="#64748b" />
                        {n.title || 'Untitled notification'}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{n.message || n.body || ''}</div>
                    </td>
                    <td style={{ fontSize: 12, color: '#475569' }}>{n.user?.email || n.userId || 'Platform-wide'}</td>
                    <td style={{ fontSize: 12, color: '#475569' }}>{n.type || 'General'}</td>
                    <td>
                      <span className={`${styles.badge} ${n.isRead ? styles.badgeNeutral : styles.badgeInfo}`}>
                        {n.isRead ? 'Read' : 'Unread'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {n.createdAt ? formatDateTime(n.createdAt) : 'N/A'}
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
