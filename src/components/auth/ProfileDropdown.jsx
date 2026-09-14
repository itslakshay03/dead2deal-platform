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
        aria-label="Open profile menu"
      >
        <div
          className={styles.avatar}
          style={{ background: user.avatarColor || '#059669' }}
          aria-hidden="true"
        >
          {user.initials}
        </div>
        <div className={styles.triggerInfo}>
          <span className={styles.triggerName}>{user.name.split(' ')[0]}</span>
          <span className={styles.triggerRole}>{user.role === 'seller' ? 'Seller' : 'Buyer'}</span>
        </div>
        <ChevronDown
          size={14}
          className={`${styles.caret} ${open ? styles.caretOpen : ''}`}
        />
      </button>

      {open && (
        <div className={styles.dropdown} role="menu" aria-label="Profile menu">
          {/* User info */}
          <div className={styles.userInfo}>
            <div
              className={styles.dropdownAvatar}
              style={{ background: user.avatarColor || '#059669' }}
            >
              {user.initials}
            </div>
            <div>
              <p className={styles.userName}>{user.name}</p>
              <p className={styles.userCompany}>{user.company}</p>
              <span className={`${styles.roleBadge} ${user.role === 'seller' ? styles.roleSeller : styles.roleBuyer}`}>
                {user.role === 'seller' ? '📦 Seller' : '🛒 Buyer'}
              </span>
            </div>
          </div>

          <div className={styles.divider} />

          {/* Menu items */}
          <div className={styles.menuItems}>
            <button
              id="profile-menu-profile"
              className={styles.menuItem}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <User size={15} className={styles.menuIcon} />
              Profile
              <span className={styles.menuItemSoon}>Soon</span>
            </button>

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

            <button
              id="profile-menu-settings"
              className={styles.menuItem}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <Settings size={15} className={styles.menuIcon} />
              Settings
              <span className={styles.menuItemSoon}>Soon</span>
            </button>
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
