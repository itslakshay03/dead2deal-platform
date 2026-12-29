import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { TYPE_META, relativeTime } from '../../data/notifications';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './Notifications.module.css';

// ── Filter config ──────────────────────────────────────────────────
const SELLER_FILTERS = ['All', 'Unread', 'Read', 'Transactions', 'Inventory', 'Intelligence', 'System'];
const BUYER_FILTERS  = ['All', 'Unread', 'Read', 'Transactions', 'Inventory', 'System'];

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
  const isSeller = user?.role === 'seller';
  const isBuyer  = !isSeller;

  const { notifications, unreadCount, markRead, markUnread, markAllRead } = useNotifications();
  const navigate = useNavigate();

  const [search,       setSearch]      = useState('');
  const [activeFilter, setFilter]      = useState('All');
  const [sort,         setSort]        = useState('newest');

  const availableFilters = isBuyer ? BUYER_FILTERS : SELLER_FILTERS;

  // ── Filtered + sorted list ─────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...notifications];

    // Absolute AI Rule: Buyer UI must never show Intelligence category
    if (isBuyer) {
      list = list.filter(n => n.category !== 'Intelligence');
    }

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
  }, [notifications, activeFilter, search, sort, isBuyer]);

  // ── Summary counts ─────────────────────────────────────────────
  const counts = useMemo(() => {
    const base = isBuyer ? notifications.filter(n => n.category !== 'Intelligence') : notifications;
    return {
      unread:       base.filter(n => !n.read).length,
      transactions: base.filter(n => n.category === 'Transactions').length,
      inventory:    base.filter(n => n.category === 'Inventory').length,
      system:       base.filter(n => n.category === 'System').length,
      intelligence: isBuyer ? 0 : base.filter(n => n.category === 'Intelligence').length,
    };
  }, [notifications, isBuyer]);

  function handleAction(notif) {
    markRead(notif.id);
    if (notif.actionPath) navigate(notif.actionPath);
  }

  const summaryCards = isBuyer
    ? [
        { label: 'Unread',       count: counts.unread,       filter: 'Unread',       accent: true },
        { label: 'Transactions', count: counts.transactions, filter: 'Transactions'  },
        { label: 'Inventory',    count: counts.inventory,    filter: 'Inventory'     },
        { label: 'System',       count: counts.system,       filter: 'System'        },
      ]
    : [
        { label: 'Unread',       count: counts.unread,       filter: 'Unread',       accent: true },
        { label: 'Transactions', count: counts.transactions, filter: 'Transactions'  },
        { label: 'Inventory',    count: counts.inventory,    filter: 'Inventory'     },
        { label: 'Intelligence', count: counts.intelligence, filter: 'Intelligence'  },
      ];

  const content = (
    <div className={styles.pageContent}>

      {/* ── Page header ── */}
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Notifications</h1>
        <p className={styles.pageSubtitle}>Stay updated on your Dead2Deal activity and orders.</p>
      </div>

      {/* ── Summary KPI row ── */}
      <div className={styles.summaryRow}>
        {summaryCards.map(({ label, count, filter, accent }) => (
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
          {availableFilters.map(f => (
            <button
              key={f}
              className={`${styles.filterBtn} ${activeFilter === f ? styles.filterBtnActive : ''}`}
              onClick={() => setFilter(f)}
              type="button"
              id={`filter-${f.toLowerCase()}`}
            >
              {f}
              {f === 'Unread' && counts.unread > 0 && (
                <span className={styles.unreadBadge}>{counts.unread}</span>
              )}
            </button>
          ))}
        </div>

        {/* Sort + Mark all read */}
        <div className={styles.rightControls}>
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

          {counts.unread > 0 && (
            <button
              className={styles.markAllBtn}
              onClick={markAllRead}
              type="button"
              id="mark-all-read"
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
          <p className={styles.emptyTitle}>No notifications found</p>
          <p className={styles.emptyText}>
            {search
              ? 'Try different search keywords.'
              : activeFilter !== 'All'
              ? `No ${activeFilter.toLowerCase()} notifications at this time.`
              : 'You have no notifications yet.'}
          </p>
          {(search || activeFilter !== 'All') && (
            <button
              className={styles.emptyResetBtn}
              onClick={() => { setSearch(''); setFilter('All'); }}
              type="button"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className={styles.notifList} role="feed" aria-label="Notifications feed">
          {filtered.map(notif => {
            const meta = TYPE_META[notif.type] || { icon: 'ℹ️', color: '#6b7280', label: notif.type };
            const catCls = categoryClass(notif.category, styles);

            return (
              <div
                key={notif.id}
                className={`${styles.notifItem} ${!notif.read ? styles.notifItemUnread : ''}`}
                id={`notif-${notif.id}`}
              >
                {/* Type icon */}
                <div
                  className={styles.notifIconWrap}
                  style={{ background: `${meta.color}18`, borderColor: `${meta.color}40` }}
                  aria-hidden="true"
                >
                  <span className={styles.notifEmoji}>{meta.icon}</span>
                </div>

                {/* Content */}
                <div className={styles.notifContent}>
                  <div className={styles.notifHeader}>
                    <div className={styles.notifMeta}>
                      <span className={`${styles.categoryTag} ${catCls}`}>
                        {notif.category}
                      </span>
                      <span className={styles.notifTime}>
                        {relativeTime(notif.timestamp)}
                      </span>
                    </div>

                    {/* Meta company/product chip */}
                    {notif.meta?.company && (
                      <span className={styles.companyChip}>
                        {notif.meta.company}
                      </span>
                    )}
                  </div>

                  <p className={styles.notifTitle}>{notif.title}</p>
                  <p className={styles.notifDesc}>{notif.description}</p>

                  {/* Actions row */}
                  <div className={styles.notifActions}>
                    {notif.actionLabel && notif.actionPath && (
                      <button
                        className={styles.actionBtn}
                        onClick={() => handleAction(notif)}
                        type="button"
                        id={`action-${notif.id}`}
                      >
                        {notif.actionLabel} &rarr;
                      </button>
                    )}

                    {notif.read ? (
                      <button
                        className={styles.toggleReadBtn}
                        onClick={() => markUnread(notif.id)}
                        type="button"
                        id={`unread-${notif.id}`}
                      >
                        Mark as unread
                      </button>
                    ) : (
                      <button
                        className={styles.toggleReadBtn}
                        onClick={() => markRead(notif.id)}
                        type="button"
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

  // ── Layout: sellers get DashboardLayout, buyers get PublicNavbar + Footer ──
  if (isSeller) {
    return <DashboardLayout>{content}</DashboardLayout>;
  }

  // Buyer: standard container with PublicNavbar and Footer
  return (
    <div style={{ background: 'var(--color-gray-50)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <main style={{ maxWidth: 1100, width: '100%', margin: '0 auto', padding: '2rem 1.5rem', flex: 1 }}>
        {content}
      </main>
      <Footer />
    </div>
  );
}
