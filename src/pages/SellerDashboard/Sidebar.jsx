import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, Zap, Users, MessageSquare,
  BarChart3, Settings, ChevronLeft, ChevronRight,
  LogOut, HelpCircle, Bell, Plus, House, Target, Truck, User
} from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useNotifications } from '../../context/NotificationsContext';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const SELLER_NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Dashboard',             path: '/dashboard',       exact: true  },
  { icon: Package,         label: 'Inventory',             path: '/inventory',       exact: false },
  { icon: Target,          label: 'Buyer Matching',        path: '/buyer-matching',  exact: false },
  { icon: MessageSquare,   label: 'Offers / RFQs',         path: '/offers',          exact: false },
  { icon: Truck,           label: 'Orders / Deals',        path: '/orders',          exact: false },
  { icon: BarChart3,       label: 'Analytics',             path: '/analytics',       exact: false },
  { icon: Bell,            label: 'Notifications',          path: '/notifications',   exact: false },
  { icon: User,            label: 'Profile',               path: '/profile',         exact: false },
  { icon: Settings,        label: 'Settings',              path: '/settings',        exact: false },
];

// A buyer has no inventory, no buyer matching and no listings of their own.
const BUYER_NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Dashboard',      path: '/buyer-dashboard', exact: true },
  { icon: MessageSquare,   label: 'Offers / RFQs',  path: '/offers',        exact: false },
  { icon: Truck,           label: 'Orders / Deals', path: '/orders',        exact: false },
  { icon: Bell,            label: 'Notifications',  path: '/notifications', exact: false },
  { icon: User,            label: 'Profile',        path: '/profile',       exact: false },
  { icon: Settings,        label: 'Settings',       path: '/settings',      exact: false },
];

export default function Sidebar({ seller, collapsed, onToggle }) {
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();

  const { logout, user } = useAuth();
  const role = String(user?.role || '').toLowerCase();
  const NAV_ITEMS = role === 'buyer' ? BUYER_NAV_ITEMS : SELLER_NAV_ITEMS;
  const displayName = seller?.name || user?.name || (role === 'buyer' ? 'Buyer' : 'Seller');
  // Under the account name the portal shows the company. A bare dash read as missing data.
  // user.company can be an object or a string depending on the endpoint, and seller.company is
  // already a name. Reading only one shape showed "Company not provided" for accounts that had one.
  const companyName =
    (typeof user?.company === 'string' && user.company) ||
    user?.company?.companyName ||
    seller?.company ||
    seller?.companyName ||
    null;
  const displayCompany = companyName || 'Company not provided';
  const displayLocation = seller?.location || user?.company?.city || null;
  const initials = String(displayName)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  const [signOutOpen, setSignOutOpen] = useState(false);
  const handleLogout = () => {
    setSignOutOpen(true);
  };
  const confirmSignOut = () => {
    setSignOutOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      {/* Brand */}
      <div className={styles.brand}>
        <div className={styles.brandLogo}>
          <span className={styles.brandIcon}>📦</span>
          {!collapsed && (
            <div className={styles.brandText}>
              <span className={styles.brandName}>Dead2Deal</span>
              <span className={styles.brandTag}>{role === 'buyer' ? 'Buyer Portal' : 'Seller Portal'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Seller mini-profile */}
      {!collapsed && (
        <div className={styles.sellerProfile}>
          <div
            className={styles.sellerAvatar}
            style={{ background: seller?.logoColor || '#059669' }}
          >
            {seller?.initials || initials || 'DD'}
          </div>
          <div className={styles.sellerInfo}>
            <p className={styles.sellerName}>{displayName}</p>
            <p className={styles.sellerLocation}>{displayCompany}</p>
            {displayLocation && <p className={styles.sellerLocation}>{displayLocation}</p>}
          </div>
          {seller?.verified && (
            <span className={styles.verifiedDot} title="Verified Business" />
          )}
        </div>
      )}

      {/* Navigation */}
      <nav className={styles.nav}>
        <p className={!collapsed ? styles.navLabel : styles.navLabelHidden}>Menu</p>
        <ul className={styles.navList}>
          {NAV_ITEMS.map(({ icon: Icon, label, path, exact }) => (
            <li key={path}>
              <NavLink
                to={path}
                end={exact}
                className={({ isActive }) =>
                  `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
                }
                title={collapsed ? label : undefined}
              >
                <Icon size={18} className={styles.navIcon} />
                {!collapsed && (
                  <span className={styles.navLabel2} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                    {label}
                    {label === 'Notifications' && unreadCount > 0 && (
                      <span style={{
                        marginLeft: 'auto', minWidth: 18, height: 18, background: '#dc2626',
                        color: '#fff', fontSize: '0.55rem', fontWeight: 800,
                        borderRadius: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px',
                      }}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom actions */}
      <div className={styles.sidebarBottom}>
        {!collapsed && (
          <button
            className={styles.homeBtn}
            onClick={() => navigate('/')}
          >
            <House size={14} />
            Home
          </button>
        )}
        <button
          className={styles.logoutBtn}
          onClick={handleLogout}
          title="Sign Out"
        >
          <LogOut size={16} />
          {!collapsed && <span>Sign Out</span>}
        </button>
        <button
          className={styles.collapseBtn}
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
          <ConfirmDialog
        open={signOutOpen}
        title="Sign out of Dead2Deal?"
        description="You will need to sign in again to manage your listings, offers and orders."
        confirmLabel="Sign out"
        onConfirm={confirmSignOut}
        onCancel={() => setSignOutOpen(false)}
      />
</aside>
  );
}
