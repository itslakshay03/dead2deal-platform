import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, ChevronDown, Menu, X, Package, LayoutDashboard, ShoppingBag } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ProfileDropdown from '../auth/ProfileDropdown';
import NotificationBell from '../notifications/NotificationBell';
import styles from './PublicNavbar.module.css';

const Dead2DealLogo = () => (
  <Link to="/" className={styles.logo} aria-label="Dead2Deal - Home">
    <div className={styles.logoIcon}>
      <Package size={20} strokeWidth={2.5} />
    </div>
    <div className={styles.logoText}>
      <span className={styles.logoName}>Dead2Deal</span>
      <span className={styles.logoTagline}>Turn Dead Stock into Live Deals.</span>
    </div>
  </Link>
);

export default function PublicNavbar({ variant = 'default' }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [category, setCategory] = useState('All Categories');
  const navigate = useNavigate();
  const { isAuthenticated, isSeller, isBuyer } = useAuth();

  const navLinks = [
    { label: 'Buy Inventory', to: '/marketplace' },
    { label: 'Sell Inventory', to: isSeller ? '/dashboard' : '/signup' },
    { label: 'Categories', to: '/marketplace' },
    { label: 'For Businesses', to: '/' },
    { label: 'How It Works', to: '/' },
    { label: 'Resources', to: '/' },
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchValue.trim()) {
      navigate(`/marketplace?search=${encodeURIComponent(searchValue)}`);
    }
  };

  return (
    <header className={`${styles.navbar} ${variant === 'marketplace' ? styles.navbarMarketplace : ''}`}>
      <div className={styles.navInner}>
        {/* Logo */}
        <Dead2DealLogo />

        {/* Marketplace variant: center search bar */}
        {variant === 'marketplace' && (
          <form className={styles.searchBar} onSubmit={handleSearch}>
            <select
              className={styles.categorySelect}
              value={category}
              onChange={e => setCategory(e.target.value)}
              aria-label="Select category"
            >
              <option>All Categories</option>
              <option>Industrial Machinery</option>
              <option>Electrical &amp; Electronics</option>
              <option>Metals &amp; Raw Materials</option>
              <option>Chemicals &amp; Polymers</option>
              <option>Packaging Materials</option>
              <option>Automotive Components</option>
              <option>Furniture &amp; Office Equipment</option>
              <option>Pharmaceuticals</option>
              <option>Textiles &amp; Apparel</option>
              <option>Food &amp; Beverages</option>
            </select>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search products, companies, or keywords..."
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              aria-label="Search inventory"
            />
            <button type="submit" className={styles.searchBtn} aria-label="Search">
              <Search size={18} />
            </button>
          </form>
        )}

        {/* Default variant: nav links */}
        {variant !== 'marketplace' && (
          <nav className={styles.navLinks} aria-label="Main navigation">
            {navLinks.map(link => (
              <NavLink
                key={link.label}
                to={link.to}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive && link.to !== '/' ? styles.navLinkActive : ''}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Right actions */}
        <div className={styles.navActions}>
          {variant === 'marketplace' && (
            <>
              <button className={styles.dropdownLink} aria-label="For Buyers menu">
                For Buyers <ChevronDown size={14} />
              </button>
              <button className={styles.dropdownLink} aria-label="For Sellers menu">
                For Sellers <ChevronDown size={14} />
              </button>
              <button className={styles.dropdownLink} aria-label="Resources menu">
                Resources <ChevronDown size={14} />
              </button>
            </>
          )}

          {/* ── Auth-aware right section ── */}
          {isAuthenticated ? (
            <>
              {isSeller && (
                <Link to="/dashboard" className={styles.loginBtn} id="nav-dashboard-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <LayoutDashboard size={14} /> Dashboard
                </Link>
              )}
              {isBuyer && (
                <>
                  <Link to="/marketplace" className={styles.loginBtn} id="nav-marketplace-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <ShoppingBag size={14} /> Marketplace
                  </Link>
                  <Link to="/offers" className={styles.loginBtn} id="nav-my-offers-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    My Offers
                  </Link>
                  <Link to="/demand" className={styles.loginBtn} id="nav-demand-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    Find Inventory
                  </Link>
                </>
              )}
              <NotificationBell />
              <ProfileDropdown />
            </>
          ) : (
            <>
              <Link to="/login"  className={styles.loginBtn}  id="nav-login-btn">Login</Link>
              <Link to="/signup" className={styles.signupBtn} id="nav-signup-btn">Sign Up</Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            className={styles.mobileMenuBtn}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className={styles.mobileMenu}>
          {navLinks.map(link => (
            <Link
              key={link.label}
              to={link.to}
              className={styles.mobileLink}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className={styles.mobileDivider} />
          {isAuthenticated ? (
            <>
              {isSeller && (
                <Link to="/dashboard" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                  Dashboard
                </Link>
              )}
              {isBuyer && (
                <Link to="/marketplace" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                  Marketplace
                </Link>
              )}
            </>
          ) : (
            <>
              <Link to="/login" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>Login</Link>
              <Link to="/signup" className={`${styles.mobileLink} ${styles.mobileLinkCta}`} onClick={() => setMobileOpen(false)}>Sign Up</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
