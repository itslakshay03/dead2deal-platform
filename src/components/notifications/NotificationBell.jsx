import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '../../context/NotificationsContext';
import { useAuth } from '../../context/AuthContext';
import { TYPE_META, relativeTime } from '../../data/notifications';
import styles from './NotificationBell.module.css';

const SELLER_DROP_TABS = ['All', 'Transactions', 'Inventory', 'Intelligence'];
const BUYER_DROP_TABS  = ['All', 'Transactions', 'Inventory', 'System'];

export default function NotificationBell() {
  const { isSeller } = useAuth();
  const [open, setOpen]       = useState(false);
  const [tab, setTab]         = useState('All');
  const wrapRef               = useRef(null);
  const navigate              = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

  const dropTabs = isSeller ? SELLER_DROP_TABS : BUYER_DROP_TABS;

  // Close on outside click
  const handleBackdrop = useCallback(() => setOpen(false), []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Filtered list for dropdown (max 8 items) — strictly filter out Intelligence for buyers
  const visible = notifications
    .filter(n => isSeller || n.category !== 'Intelligence')
    .filter(n => tab === 'All' || n.category === tab)
    .slice(0, 8);

  function handleItemClick(notif) {
    markRead(notif.id);
    setOpen(false);
    if (notif.actionPath) navigate(notif.actionPath);
  }

  return (
    <div className={styles.wrapper} ref={wrapRef}>
      {/* Bell button */}
      <button
        id="notification-bell-btn"
        className={`${styles.bellBtn} ${open ? styles.bellBtnActive : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Backdrop */}
      {open && <div className={styles.backdrop} onClick={handleBackdrop} aria-hidden="true" />}

      {/* Dropdown */}
      {open && (
        <div
          className={styles.dropdown}
          role="dialog"
          aria-label="Notifications panel"
        >
          {/* Header */}
          <div className={styles.dropHeader}>
            <p className={styles.dropTitle}>
              Notifications{unreadCount > 0 ? ` · ${unreadCount} unread` : ''}
            </p>
            {unreadCount > 0 && (
              <button className={styles.markAllBtn} onClick={markAllRead} id="mark-all-read-btn">
                Mark all as read
              </button>
            )}
          </div>

          {/* Tab filters */}
          <div className={styles.tabs} role="tablist">
            {dropTabs.map(t => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Notification list */}
          <div className={styles.list} role="list">
            {visible.length === 0 ? (
              <p className={styles.dropEmpty}>No notifications in this category.</p>
            ) : (
              visible.map(notif => {
                const meta = TYPE_META[notif.type] || { icon: '🔔', color: '#6b7280' };
                return (
                  <div
                    key={notif.id}
                    role="listitem"
                    className={`${styles.item} ${!notif.read ? styles.itemUnread : ''}`}
                    onClick={() => handleItemClick(notif)}
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && handleItemClick(notif)}
                    aria-label={notif.title}
                  >
                    <div
                      className={styles.itemIcon}
                      style={{ background: `${meta.color}18` }}
                    >
                      {meta.icon}
                    </div>
                    <div className={styles.itemBody}>
                      <p className={styles.itemTitle}>{notif.title}</p>
                      <p className={styles.itemDesc}>{notif.description}</p>
                      <span className={styles.itemTime}>{relativeTime(notif.timestamp)}</span>
                    </div>
                    {!notif.read && <div className={styles.unreadDot} aria-label="Unread" />}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className={styles.dropFooter}>
            <Link
              to="/notifications"
              className={styles.viewAllBtn}
              onClick={() => setOpen(false)}
              id="view-all-notifications-btn"
            >
              View All Notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
