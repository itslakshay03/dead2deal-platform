import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Bell, ExternalLink, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import styles from './AdminLayout.module.css';

const TITLE_MAP = {
  '/admin': 'Platform Overview',
  '/admin/users': 'User & Account Management',
  '/admin/inventory': 'Platform Inventory Catalog',
  '/admin/kyc': 'KYC & Entity Verification',
  '/admin/rfqs': 'RFQs & Negotiations Monitor',
  '/admin/orders': 'Orders & Escrow Transactions',
  '/admin/disputes': 'Disputes & Claims Desk',
  '/admin/analytics': 'Platform Macro Analytics',
  '/admin/notifications': 'Operations Notifications',
  '/admin/settings': 'Platform & Operational Settings',
};

export default function AdminHeader({ onMenuToggle }) {
  const location = useLocation();
  const { user } = useAuth();
  const currentTitle = TITLE_MAP[location.pathname] || 'Administration';

  return (
    <header className={styles.header}>
      <div className={styles.headerLeft}>
        <button
          type="button"
          className={styles.menuToggle}
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className={styles.headerBreadcrumbs}>
          <span>Dead2Deal Admin</span>
          <span>/</span>
          <span className={styles.headerBreadcrumbsCurrent}>{currentTitle}</span>
        </div>
      </div>

      <div className={styles.headerRight}>
        {/* System telemetry indicator */}
        <div className={styles.systemStatus} title="Real-time Platform Health: All services operational">
          <span className={styles.statusDot} />
          <span>Platform: Healthy • Operational</span>
        </div>

        {/* Link to public marketplace */}
        <Link to="/marketplace" className={styles.marketplaceLink} target="_blank" rel="noopener noreferrer">
          <span>Marketplace</span>
          <ExternalLink size={12} style={{ display: 'inline', marginLeft: 4 }} />
        </Link>

        {/* Notifications shortcut */}
        <Link
          to="/admin/notifications"
          className={styles.notifBtn}
          title="Operations Notifications"
          aria-label="Operations Notifications"
        >
          <Bell size={17} />
          <span className={styles.notifBadge} />
        </Link>
      </div>
    </header>
  );
}
