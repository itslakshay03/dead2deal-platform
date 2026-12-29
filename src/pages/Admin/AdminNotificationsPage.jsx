import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Search, Filter, AlertTriangle, ShieldCheck, FileText, ShoppingBag, Package, Check, Eye } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { loadNotifications, saveNotifications } from '../../data/notifications';
import styles from './admin.module.css';

const TABS = ['All', 'Unread', 'System', 'Operational', 'Commercial'];

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState(() => loadNotifications('user_admin', 'admin'));
  const [activeTab, setActiveTab] = useState('All');
  const [search, setSearch] = useState('');

  const filteredNotifs = useMemo(() => {
    return notifications.filter(n => {
      const matchSearch =
        n.title.toLowerCase().includes(search.toLowerCase()) ||
        n.description.toLowerCase().includes(search.toLowerCase());

      const matchTab =
        activeTab === 'All' ? true :
        activeTab === 'Unread' ? !n.read :
        n.category === activeTab;

      return matchSearch && matchTab;
    });
  }, [notifications, activeTab, search]);

  const handleToggleRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, read: !n.read } : n);
    setNotifications(updated);
    saveNotifications('user_admin', updated);
  };

  const handleMarkAllRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
    saveNotifications('user_admin', updated);
  };

  const getIcon = (n) => {
    if (n.relatedType === 'dispute') return <AlertTriangle size={16} color="#dc2626" />;
    if (n.relatedType === 'kyc') return <ShieldCheck size={16} color="#059669" />;
    if (n.relatedType === 'rfq') return <FileText size={16} color="#d97706" />;
    if (n.relatedType === 'order') return <ShoppingBag size={16} color="#0284c7" />;
    if (n.relatedType === 'inventory') return <Package size={16} color="#7c3aed" />;
    return <Bell size={16} color="#475569" />;
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Operations Notifications</h1>
          <p className={styles.pageSubtitle}>
            System events, escrow status changes, KYC submissions, and high-value transaction alerts.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={handleMarkAllRead}
          >
            <CheckCheck size={14} /> Mark All as Read
          </button>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.tabGroup}>
            {TABS.map(tab => (
              <button
                key={tab}
                type="button"
                className={`${styles.tabBtn} ${activeTab === tab ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className={styles.searchBox}>
            <Search size={15} color="#64748b" />
            <input
              type="text"
              placeholder="Search notifications..."
              className={styles.searchInput}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.cardBody} style={{ padding: 0 }}>
          {filteredNotifs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
              No notifications match your current filter.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {filteredNotifs.map(n => (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '16px 20px',
                    borderBottom: '1px solid #f1f5f9',
                    backgroundColor: n.read ? '#ffffff' : '#f8fafc',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: 8,
                      backgroundColor: '#f1f5f9', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, marginTop: 2
                    }}>
                      {getIcon(n)}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, color: '#0f172a', fontSize: 13.5 }}>{n.title}</span>
                        <span className={`${styles.badge} ${
                          n.category === 'System' ? styles.badgeNeutral :
                          n.category === 'Operational' ? styles.badgeInfo : styles.badgeWarning
                        }`}>
                          {n.category}
                        </span>
                        {!n.read && (
                          <span style={{
                            width: 6, height: 6, borderRadius: '50%', backgroundColor: '#dc2626'
                          }} />
                        )}
                      </div>
                      <p style={{ margin: '4px 0 6px', fontSize: 13, color: '#475569', lineHeight: 1.4 }}>
                        {n.description}
                      </p>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>
                        {new Date(n.timestamp).toLocaleString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {n.actionPath && (
                      <Link to={n.actionPath} className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}>
                        {n.actionLabel || 'View'}
                      </Link>
                    )}
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnOutline} ${styles.btnSm}`}
                      onClick={() => handleToggleRead(n.id)}
                      title={n.read ? 'Mark as Unread' : 'Mark as Read'}
                    >
                      {n.read ? 'Unread' : <Check size={12} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
