import React, { useState, useEffect, useCallback } from 'react';
import { Shield, RefreshCw, Filter, Clock, Activity, User } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import adminService from '../../services/adminService';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

// The menu starts from the actions the desk knows about and grows with whatever the log holds:
// the API returns the distinct values actually present, so a new action type is filterable the
// first time it is written rather than only by scrolling.
const KNOWN_ACTIONS = [
  'USER_SUSPENDED', 'USER_REACTIVATED', 'SELLER_SUSPENDED', 'SELLER_REACTIVATED',
  'INVENTORY_STATUS_CHANGED', 'LISTING_PUBLISHED', 'LISTING_UNPUBLISHED',
  'ORDER_STATUS_CHANGED', 'DISPUTE_RESOLVED',
];
const KNOWN_ENTITY_TYPES = ['USER', 'SELLER', 'INVENTORY_ITEM', 'ORDER'];

// One short line for the row, the whole object in the open panel.
function payloadSummary(metadata) {
  let text;
  try {
    text = JSON.stringify(metadata);
  } catch {
    text = String(metadata);
  }
  if (!text) return 'No payload';
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

function filterOptions(known, facetValues, selected) {
  const values = new Set(known);
  for (const value of facetValues || []) values.add(value);
  if (selected) values.add(selected);
  return [...values].sort((a, b) => a.localeCompare(b));
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [facets, setFacets] = useState({ actions: [], entityTypes: [] });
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
        // The menu is the union of what the API says the log holds and what this page is
        // showing, so a value on screen can always be selected even if the facet call fails.
        const rows = res.items || [];
        setFacets({
          actions: [...new Set([
            ...(res.facets?.actions || []).map((row) => (typeof row === 'string' ? row : row.value)),
            ...rows.map((row) => row.action),
          ].filter(Boolean))],
          entityTypes: [...new Set([
            ...(res.facets?.entityTypes || []).map((row) => (typeof row === 'string' ? row : row.value)),
            ...rows.map((row) => row.entityType),
          ].filter(Boolean))],
        });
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
              {filterOptions(KNOWN_ACTIONS, facets.actions, actionFilter).map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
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
              {filterOptions(KNOWN_ENTITY_TYPES, facets.entityTypes, entityFilter).map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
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
          <table className={`${styles.table} ${styles.auditTable}`}>
            <thead>
              <tr>
                <th>Timestamp</th>
                {/* A seller changing their own listing writes the same action as admin
                    moderation, so the column names the actor and its role rather than
                    claiming every row was an administrator. */}
                <th>Actor</th>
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
                          <div style={{ fontSize: 11, color: '#64748b', maxWidth: 200, overflowWrap: 'anywhere' }}>
                            {log.adminUser?.email || log.adminUserId}
                            {log.adminUser?.role ? ` · ${String(log.adminUser.role).toLowerCase()}` : ''}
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
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b', maxWidth: 150 }}>
                      <span style={{ display: 'inline-block', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' }} title={log.entityId}>
                        {log.entityId}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: '#334155' }}>
                      {log.metadata ? (
                        // The payload is a JSON blob of a few hundred characters. Printed in full
                        // on one line it set the width of the whole table and grew the row until
                        // the timestamp and actor beside it read as empty cells. One line here,
                        // the whole object on demand.
                        <details className={styles.auditMeta}>
                          <summary title="Show the full payload">{payloadSummary(log.metadata)}</summary>
                          <pre className={styles.auditMetaBody}>{JSON.stringify(log.metadata, null, 2)}</pre>
                        </details>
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
