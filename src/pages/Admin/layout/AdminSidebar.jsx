import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Package,
  ShieldCheck,
  FileText,
  ShoppingBag,
  AlertTriangle,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  ExternalLink,
  Store,
  UserCheck,
  Handshake,
  History,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import styles from './AdminLayout.module.css';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Buyers', to: '/admin/buyers', icon: UserCheck },
  { label: 'Sellers', to: '/admin/sellers', icon: Store },
  { label: 'Inventory', to: '/admin/inventory', icon: Package },
  { label: 'RFQs', to: '/admin/rfqs', icon: FileText },
  { label: 'Offers', to: '/admin/offers', icon: Handshake },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: History },
  { label: 'KYC & Verification', to: '/admin/kyc', icon: ShieldCheck, badgeKey: 'kyc' },
  { label: 'Disputes', to: '/admin/disputes', icon: AlertTriangle, badgeKey: 'disputes' },
  { label: 'Platform Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export default function AdminSidebar({ onLinkClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showConfirmLogout, setShowConfirmLogout] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/admin-login', { replace: true });
  };

  return (
    <aside className={styles.sidebar}>
      {/* Brand */}
      <div className={styles.sidebarHeader}>
        <div className={styles.brandLogo}>D</div>
        <div className={styles.brandInfo}>
          <h1 className={styles.brandTitle}>Dead2Deal</h1>
          <span className={styles.brandBadge}>Operations Desk</span>
        </div>
      </div>

      {/* Nav links */}
      <nav className={styles.navSection} aria-label="Admin Navigation">
        <span className={styles.navSectionLabel}>Management</span>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
              }
              onClick={onLinkClick}
            >
              <Icon size={17} className={styles.navItemIcon} />
              <span>{item.label}</span>
              {item.badgeKey === 'disputes' && (
                <span className={styles.navItemBadge} title="Open Disputes">1</span>
              )}
              {item.badgeKey === 'kyc' && (
                <span className={styles.navItemBadge} style={{ backgroundColor: '#d97706' }} title="Pending KYC">1</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / Profile */}
      <div className={styles.sidebarFooter}>
        <div className={styles.adminProfile}>
          <div className={styles.adminAvatar}>
            {user?.initials || 'AD'}
          </div>
          <div className={styles.adminInfo}>
            <span className={styles.adminName}>{user?.name || 'Platform Admin'}</span>
            <span className={styles.adminRole}>{user?.email || 'admin@dead2deal.com'}</span>
          </div>
        </div>

        {showConfirmLogout ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
            <span style={{ fontSize: 11, color: '#f87171', textAlign: 'center' }}>Confirm Sign Out?</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  flex: 1, padding: '5px', background: '#dc2626', color: '#fff',
                  border: 'none', borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: 'pointer'
                }}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmLogout(false)}
                style={{
                  flex: 1, padding: '5px', background: '#334155', color: '#cbd5e1',
                  border: 'none', borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={() => setShowConfirmLogout(true)}
            id="admin-sidebar-signout-btn"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        )}
      </div>
    </aside>
  );
}
