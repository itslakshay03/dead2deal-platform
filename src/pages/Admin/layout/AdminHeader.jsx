import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiClient } from '../../../services/apiClient';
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

  const [health, setHealth] = useState({ label: 'Checking platform…', color: '#94a3b8', title: 'Asking the API how it is' });

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      apiClient
        .get('/health', { timeoutMs: 8000 })
        .then((res) => {
          if (cancelled) return;
          const warnings = Array.isArray(res?.warnings) ? res.warnings : [];
          setHealth(
            warnings.length
              ? { label: `Platform: Degraded (${warnings.length})`, color: '#d97706', title: warnings.join(' ') }
              : { label: 'Platform: Healthy • Operational', color: '#059669', title: 'The API answered its health check and reported no configuration warnings.' }
          );
        })
        .catch(() => {
          if (cancelled) return;
          setHealth({ label: 'Platform: not answering', color: '#dc2626', title: 'The API did not answer its health check.' });
        });
    };
    check();
    const timer = setInterval(check, 60000);
    return () => { cancelled = true; clearInterval(timer); };
  }, []);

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
        {/* Real health, not a label: this used to say "Healthy" on every admin page before any
            request had been made, which is a promise the screen could not keep. */}
        <div className={styles.systemStatus} title={health.title}>
          <span className={styles.statusDot} style={{ background: health.color }} />
          <span>{health.label}</span>
        </div>

        {/* Link to public marketplace */}
        <Link to="/marketplace" className={styles.marketplaceLink} target="_blank" rel="noopener noreferrer" aria-label="Marketplace">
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
