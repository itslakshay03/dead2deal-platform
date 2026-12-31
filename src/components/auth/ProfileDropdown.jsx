import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, ShoppingBag, Settings, LogOut, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './ProfileDropdown.module.css';

export default function ProfileDropdown() {
  const { user, logout, isSeller } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dropRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className={styles.wrapper} ref={dropRef}>
      <button
        id="profile-dropdown-btn"
        className={styles.trigger}
        onClick={() => setOpen(p => !p)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <div
          className={styles.avatar}
          style={{ background: user.avatarColor || '#047857' }}
          aria-hidden="true"
        >
          {user.initials}
        </div>
        <div className={styles.triggerInfo}>
          <span className={styles.triggerName}>{user.name.split(' ')[0]}</span>
          <span className={styles.triggerRole}>{user.role === 'admin' ? 'Admin' : (user.role === 'seller' ? 'Seller' : 'Buyer')}</span>
        </div>
        <ChevronDown
          size={14}
          className={`${styles.caret} ${open ? styles.caretOpen : ''}`}
        />
        {/* On a phone the name and role are hidden and the initials are aria-hidden, which left
            the button with no accessible name at all. This keeps one at every width without
            overriding the visible text, which is what WCAG 2.5.3 asks for. */}
        <span className="sr-only">open profile menu</span>
      </button>

      {open && (
        <div className={styles.dropdown} role="menu" aria-label="Profile menu">
          {/* User info */}
          <div className={styles.userInfo}>
            <div
              className={styles.dropdownAvatar}
              style={{ background: user.avatarColor || '#0f172a' }}
            >
              {user.initials}
            </div>
            <div>
              <p className={styles.userName}>{user.name}</p>
              <p className={styles.userCompany}>{user.company}</p>
              <span className={`${styles.roleBadge} ${user.role === 'admin' ? styles.roleAdmin : (user.role === 'seller' ? styles.roleSeller : styles.roleBuyer)}`}
                style={user.role === 'admin' ? { background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1' } : {}}>
                {user.role === 'admin' ? '🛡️ Platform Admin' : (user.role === 'seller' ? '📦 Seller' : '🛒 Buyer')}
              </span>
            </div>
          </div>

          <div className={styles.divider} />

          {/* Menu items */}
          <div className={styles.menuItems}>
            {user.role === 'admin' ? (
              <>
                <Link
                  to="/admin"
                  id="profile-menu-admin-overview"
                  className={styles.menuItemLink}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <LayoutDashboard size={15} className={styles.menuIcon} />
                  Platform Overview
                </Link>
                <Link
                  to="/admin/users"
                  id="profile-menu-admin-users"
                  className={styles.menuItemLink}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <User size={15} className={styles.menuIcon} />
                  User Management
                </Link>
                <Link
                  to="/admin/orders"
                  id="profile-menu-admin-orders"
                  className={styles.menuItemLink}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <ShoppingBag size={15} className={styles.menuIcon} />
                  Orders &amp; Escrow
                </Link>
                <Link
                  to="/admin/settings"
                  id="profile-menu-admin-settings"
                  className={styles.menuItemLink}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <Settings size={15} className={styles.menuIcon} />
                  Admin Settings
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/profile"
                  id="profile-menu-profile"
                  className={styles.menuItemLink}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <User size={15} className={styles.menuIcon} />
                  Company Profile
                </Link>

                {isSeller ? (
                  <Link
                    to="/dashboard"
                    className={styles.menuItemLink}
                    role="menuitem"
                    id="profile-menu-dashboard"
                    onClick={() => setOpen(false)}
                  >
                    <LayoutDashboard size={15} className={styles.menuIcon} />
                    Seller Dashboard
                  </Link>
                ) : (
                  <Link
                    to="/marketplace"
                    className={styles.menuItemLink}
                    role="menuitem"
                    id="profile-menu-marketplace"
                    onClick={() => setOpen(false)}
                  >
                    <ShoppingBag size={15} className={styles.menuIcon} />
                    Marketplace
                  </Link>
                )}

                <Link
                  to="/orders"
                  className={styles.menuItemLink}
                  role="menuitem"
                  id="profile-menu-orders"
                  onClick={() => setOpen(false)}
                >
                  <ShoppingBag size={15} className={styles.menuIcon} />
                  {isSeller ? 'Customer Orders' : 'My Purchase Orders'}
                </Link>

                <Link
                  to={isSeller ? '/settings' : '/profile'}
                  id="profile-menu-settings"
                  className={styles.menuItemLink}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  <Settings size={15} className={styles.menuIcon} />
                  {isSeller ? 'Operations Settings' : 'Account Settings'}
                </Link>
              </>
            )}
          </div>

          <div className={styles.divider} />

          {/* Logout */}
          <button
            id="profile-menu-logout"
            className={`${styles.menuItem} ${styles.menuItemLogout}`}
            role="menuitem"
            onClick={handleLogout}
          >
            <LogOut size={15} className={styles.menuIcon} />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
