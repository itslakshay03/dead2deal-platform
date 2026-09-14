import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { TYPE_META, relativeTime } from '../../data/notifications';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import styles from './Notifications.module.css';

// ── Filter config ──────────────────────────────────────────────────
const FILTERS = ['All', 'Unread', 'Read', 'Transactions', 'Inventory', 'Intelligence', 'System'];
const SORT_OPTIONS = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Oldest first', value: 'oldest' },
];

// ── Category tag class mapping ─────────────────────────────────────
function categoryClass(category, styleMap) {
  switch (category) {
    case 'Transactions':  return styleMap.categoryTransaction;
    case 'Inventory':     return styleMap.categoryInventory;
    case 'Intelligence':  return styleMap.categoryIntelligence;
    default:              return styleMap.categorySystem;
  }
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, markUnread, markAllRead } = useNotifications();
  const navigate = useNavigate();

  const [search,      setSearch]      = useState('');
  const [activeFilter, setFilter]     = useState('All');
  const [sort,         setSort]       = useState('newest');

  // ── Filtered + sorted list ─────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...notifications];

    // Filter
    if (activeFilter === 'Unread') list = list.filter(n => !n.read);
    else if (activeFilter === 'Read') list = list.filter(n => n.read);
    else if (['Transactions', 'Inventory', 'Intelligence', 'System'].includes(activeFilter))
      list = list.filter(n => n.category === activeFilter);

    // Search
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        (n.meta?.company || '').toLowerCase().includes(q) ||
        (n.meta?.product || '').toLowerCase().includes(q) ||
        (n.relatedId || '').toLowerCase().includes(q)
      );
    }

    // Sort
    list.sort((a, b) => {
      const ta = new Date(a.timestamp).getTime();
      const tb = new Date(b.timestamp).getTime();
      return sort === 'newest' ? tb - ta : ta - tb;
    });

    return list;
  }, [notifications, activeFilter, search, sort]);

  // ── Summary counts ─────────────────────────────────────────────
  const counts = useMemo(() => ({
    unread:       notifications.filter(n => !n.read).length,
    transactions: notifications.filter(n => n.category === 'Transactions').length,
    inventory:    notifications.filter(n => n.category === 'Inventory').length,
    intelligence: notifications.filter(n => n.category === 'Intelligence').length,
  }), [notifications]);

  function handleAction(notif) {
    markRead(notif.id);
    if (notif.actionPath) navigate(notif.actionPath);
  }

  const content = (
    <div className={styles.pageContent}>

      {/* ── Page header ── */}
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Notifications</h1>
        <p className={styles.pageSubtitle}>Stay updated on your Dead2Deal activity.</p>
      </div>

      {/* ── Summary KPI row ── */}
      <div className={styles.summaryRow}>
        {[
          { label: 'Unread',       count: counts.unread,       filter: 'Unread',       accent: true },
          { label: 'Transactions', count: counts.transactions, filter: 'Transactions'  },
          { label: 'Inventory',    count: counts.inventory,    filter: 'Inventory'     },
          { label: 'Intelligence', count: counts.intelligence, filter: 'Intelligence'  },
        ].map(({ label, count, filter, accent }) => (
          <div
            key={label}
            className={`${styles.summaryCard} ${activeFilter === filter ? styles.summaryCardActive : ''}`}
            onClick={() => setFilter(activeFilter === filter ? 'All' : filter)}
            role="button" tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && setFilter(activeFilter === filter ? 'All' : filter)}
            id={`summary-${label.toLowerCase()}`}
          >
            <p className={`${styles.summaryNum} ${accent && count > 0 ? styles.summaryNumUnread : ''}`}>{count}</p>
            <p className={styles.summaryLabel}>{label}</p>
          </div>
        ))}
      </div>

      {/* ── Controls ── */}
      <div className={styles.controls}>
        {/* Search */}
        <div className={styles.searchBox}>
          <Search size={14} color="var(--color-gray-400)" />
          <input
            id="notif-search"
            className={styles.searchInput}
            type="text"
            placeholder="Search notifications…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search notifications"
          />
        </div>

        {/* Category filters */}
        <div className={styles.filterGroup} role="group" aria-label="Notification filters">
          {FILTERS.map(f => (
            <button
              key={f}
              id={`filter-${f.toLowerCase().replace(' ', '-')}`}
              className={`${styles.filterBtn} ${activeFilter === f ? styles.filterBtnActive : ''}`}
              onClick={() => setFilter(f)}
              aria-pressed={activeFilter === f}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Sort + Mark all */}
        <div className={styles.controlsRight}>
          <select
            id="notif-sort"
            className={styles.sortSelect}
            value={sort}
            onChange={e => setSort(e.target.value)}
            aria-label="Sort notifications"
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {unreadCount > 0 && (
            <button
              id="mark-all-read-page-btn"
              className={styles.markAllBtn}
              onClick={markAllRead}
            >
              Mark all as read
            </button>
          )}
        </div>
      </div>

      {/* ── Notification list ── */}
      {filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>🔔</span>
          <p className={styles.emptyTitle}>No notifications yet</p>
          <p className={styles.emptyText}>
            Important activity from your Dead2Deal account will appear here.
          </p>
          <div className={styles.emptyBtnRow}>
            {user?.role === 'seller'
              ? <Link to="/dashboard" className={styles.emptyBtn}>View Dashboard</Link>
              : <Link to="/marketplace" className={styles.emptyBtn}>Explore Marketplace</Link>
            }
          </div>
        </div>
      ) : (
        <div role="list" aria-label="Notification list">
          {filtered.map(notif => {
            const meta = TYPE_META[notif.type] || { icon: '🔔', color: '#6b7280' };
            return (
              <div
                key={notif.id}
                role="listitem"
                className={[
                  styles.notifCard,
                  notif.read ? styles.notifCardRead : styles.notifCardUnread,
                ].join(' ')}
              >
                {/* Icon */}
                <div
                  className={styles.notifIconWrap}
                  style={{ background: `${meta.color}18` }}
                  aria-hidden="true"
                >
                  {meta.icon}
                </div>

                {/* Body */}
                <div className={styles.notifBody}>

                  {/* Top row */}
                  <div className={styles.notifTop}>
                    <p className={styles.notifTitle}>{notif.title}</p>
                    <div className={styles.notifMeta}>
                      <span className={`${styles.categoryTag} ${categoryClass(notif.category, styles)}`}>
                        {notif.category}
                      </span>
                      <span className={styles.notifTime}>{relativeTime(notif.timestamp)}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className={styles.notifDesc}>{notif.description}</p>

                  {/* Meta pills */}
                  {notif.meta && Object.keys(notif.meta).length > 0 && (
                    <div className={styles.notifMeta2}>
                      {notif.meta.company   && <span className={styles.metaPill}>{notif.meta.company}</span>}
                      {notif.meta.product   && <span className={styles.metaPill}>{notif.meta.product}</span>}
                      {notif.meta.matchScore && <span className={styles.metaPill}>Match: {notif.meta.matchScore}%</span>}
                      {notif.meta.quantity  && <span className={styles.metaPill}>{notif.meta.quantity} units</span>}
                    </div>
                  )}

                  {/* Actions */}
                  <div className={styles.notifActions}>
                    {notif.actionLabel && notif.actionPath && (
                      <button
                        id={`action-${notif.id}`}
                        className={styles.actionBtn}
                        onClick={() => handleAction(notif)}
                        aria-label={`${notif.actionLabel} — ${notif.title}`}
                      >
                        {notif.actionLabel} →
                      </button>
                    )}

                    {notif.read ? (
                      <button
                        className={styles.readToggleBtn}
                        onClick={() => markUnread(notif.id)}
                        aria-label="Mark as unread"
                        id={`unread-${notif.id}`}
                      >
                        Mark as unread
                      </button>
                    ) : (
                      <button
                        className={styles.readToggleBtn}
                        onClick={() => markRead(notif.id)}
                        aria-label="Mark as read"
                        id={`read-${notif.id}`}
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>

                {/* Unread indicator */}
                {!notif.read && <div className={styles.unreadIndicator} aria-label="Unread" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ── Layout: sellers get DashboardLayout, buyers get plain wrapper ──
  if (user?.role === 'seller') {
    return <DashboardLayout>{content}</DashboardLayout>;
  }

  // Buyer: simple page with public navbar already mounted by router
  return (
    <div style={{ background: 'var(--color-gray-50)', minHeight: '100vh', paddingTop: 80 }}>
      {content}
    </div>
  );
}
