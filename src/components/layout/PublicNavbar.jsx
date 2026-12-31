import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search, ChevronDown, Menu, X, Package, LayoutDashboard,
  ShoppingBag, Heart, ShoppingCart, HelpCircle, FileText,
  Truck, ShieldCheck, House, User
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCommerce } from '../../context/CommerceContext';
import ProfileDropdown from '../auth/ProfileDropdown';
import NotificationBell from '../notifications/NotificationBell';
import styles from './PublicNavbar.module.css';

// No aria-label here: the visible "Dead2Deal" and tagline are the link's name, so what a screen
// reader announces is exactly the text on screen (axe label-content-name-mismatch).
const Dead2DealLogo = () => (
  <Link to="/" className={styles.logo}>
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
  const [activeDropdown, setActiveDropdown] = useState(null); // 'buyers' | 'sellers' | 'resources' | null

  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { isAuthenticated, isSeller, isBuyer, isAdmin, role } = useAuth();
  const { cartUniqueCount, wishlistCount } = useCommerce();

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Marketplace and Sell stay in the header after sign-in too: they used to disappear, which left
  // a signed-in visitor with no way back to the catalogue from the top of the page.
  const navLinks = [
    { label: 'Home', to: '/', end: true },
    { label: 'Buy Inventory', to: '/marketplace' },
    ...(!isSeller ? [{ label: 'Sell Inventory', to: isAuthenticated ? '/inventory/add' : '/signup' }] : [{ label: 'Sell Inventory', to: '/dashboard' }]),
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Resources', to: '/resources' },
    { label: 'About Us', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchValue.trim()) {
      navigate(`/marketplace?search=${encodeURIComponent(searchValue)}`);
    }
  };

  const toggleDropdown = (name) => {
    setActiveDropdown((prev) => (prev === name ? null : name));
  };

  return (
    <>
    <header className={`${styles.navbar} ${variant === 'marketplace' ? styles.navbarMarketplace : ''}`}>
      <div className={styles.navInner}>
        {/* Logo */}
        <Dead2DealLogo />

        {/* Marketplace variant: center search bar */}
        {variant === 'marketplace' && (
          <form className={styles.searchBar} onSubmit={handleSearch}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search products, machinery, or keywords..."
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
                end={link.end}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}

        {/* The marketplace header also holds a search field, so its nav links appear only
            when the viewport is wide enough to fit them. Before this, a signed-in visitor on
            the marketplace was left with Home and Resources while every other page showed
            the full nav. */}
        {variant === 'marketplace' && (
          <nav className={`${styles.navLinks} ${styles.navLinksMarketplace}`} aria-label="Main navigation">
            {[
              { label: 'How It Works', to: '/how-it-works' },
              { label: 'About Us', to: '/about' },
              { label: 'Contact', to: '/contact' },
            ].map(link => (
              <NavLink
                key={link.label}
                to={link.to}
                className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Right actions */}
        <div className={styles.navActions} ref={dropdownRef}>
          {variant === 'marketplace' && (
            <div className={styles.dropdownsGroup}>
              <Link to="/" className={styles.marketplaceHomeLink} aria-label="Return to home page">
                <House size={15} />
                <span>Home</span>
              </Link>

              {!isAuthenticated && (
                <>
                  {/* For Buyers Dropdown */}
                  <div className={styles.popoverWrap}>
                    <button
                      className={styles.dropdownLink}
                      onClick={() => toggleDropdown('buyers')}
                      aria-expanded={activeDropdown === 'buyers'}
                      type="button"
                    >
                      For Buyers <ChevronDown size={14} />
                    </button>
                    {activeDropdown === 'buyers' && (
                      <div className={styles.popoverMenu}>
                        <Link to="/marketplace" onClick={() => setActiveDropdown(null)}>
                          <ShoppingBag size={15} /> Browse Marketplace
                        </Link>
                        <Link to="/orders" onClick={() => setActiveDropdown(null)}>
                          <Truck size={15} /> My Purchase Orders
                        </Link>
                        <Link to="/offers" onClick={() => setActiveDropdown(null)}>
                          <Package size={15} /> My RFQs &amp; Offers
                        </Link>
                        <Link to="/demand" onClick={() => setActiveDropdown(null)}>
                          <Search size={15} /> Find Inventory / Demand
                        </Link>
                        <Link to="/how-it-works" onClick={() => setActiveDropdown(null)}>
                          <HelpCircle size={15} /> Buyer Workflow Guide
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* For Sellers Dropdown */}
                  <div className={styles.popoverWrap}>
                    <button
                      className={styles.dropdownLink}
                      onClick={() => toggleDropdown('sellers')}
                      aria-expanded={activeDropdown === 'sellers'}
                      type="button"
                    >
                      For Sellers <ChevronDown size={14} />
                    </button>
                    {activeDropdown === 'sellers' && (
                      <div className={styles.popoverMenu}>
                        <Link to="/signup" onClick={() => setActiveDropdown(null)}>
                          <LayoutDashboard size={15} /> Seller Dashboard
                        </Link>
                        <Link to="/inventory" onClick={() => setActiveDropdown(null)}>
                          <Package size={15} /> Manage Inventory
                        </Link>
                        <Link to="/inventory/new" onClick={() => setActiveDropdown(null)}>
                          <Package size={15} /> Add Surplus Listing
                        </Link>
                        <Link to="/orders" onClick={() => setActiveDropdown(null)}>
                          <Truck size={15} /> Customer Orders
                        </Link>
                        <Link to="/resources" onClick={() => setActiveDropdown(null)}>
                          <FileText size={15} /> Seller Recovery Guides
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Resources Dropdown */}
              <div className={styles.popoverWrap}>
                <button
                  className={styles.dropdownLink}
                  onClick={() => toggleDropdown('resources')}
                  aria-expanded={activeDropdown === 'resources'}
                  type="button"
                >
                  Resources <ChevronDown size={14} />
                </button>
                {activeDropdown === 'resources' && (
                  <div className={styles.popoverMenu}>
                    <Link to="/resources" onClick={() => setActiveDropdown(null)}>
                      <FileText size={15} /> Guides &amp; Handbooks
                    </Link>
                    <Link to="/how-it-works" onClick={() => setActiveDropdown(null)}>
                      <HelpCircle size={15} /> How It Works
                    </Link>
                    <Link to="/faq" onClick={() => setActiveDropdown(null)}>
                      <HelpCircle size={15} /> FAQ &amp; Escrow Help
                    </Link>
                    <Link to="/contact" onClick={() => setActiveDropdown(null)}>
                      <ShieldCheck size={15} /> Contact Operations
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Commerce quick icons are buyer-facing controls. */}
          {isBuyer && (
            <>
              <Link
                to="/wishlist"
                className={styles.iconNavBtn}
                title="Saved Wishlist"
                aria-label={`Wishlist (${wishlistCount} items)`}
              >
                <Heart size={18} />
                {wishlistCount > 0 && (
                  <span className={styles.iconBadge}>{wishlistCount}</span>
                )}
              </Link>

              <Link
                to="/cart"
                className={styles.iconNavBtn}
                title="Shopping Cart"
                aria-label={`Cart (${cartUniqueCount} items)`}
              >
                <ShoppingCart size={18} />
                {cartUniqueCount > 0 && (
                  <span className={styles.iconBadgeEmerald}>{cartUniqueCount}</span>
                )}
              </Link>
            </>
          )}

          {/* ── Auth-aware right section ── */}
          {isAuthenticated ? (
            <>
              {isSeller && (
                <Link to="/dashboard" className={styles.loginBtn} id="nav-dashboard-btn">
                  <LayoutDashboard size={14} /> Dashboard
                </Link>
              )}
              {isBuyer && (
                <>
                  <Link to="/orders" className={styles.loginBtn} id="nav-my-orders-btn">
                    Orders
                  </Link>
                  <Link to="/offers" className={styles.loginBtn} id="nav-my-offers-btn">
                    Offers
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
          {isBuyer && (
            <>
              <Link to="/cart" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                Cart ({cartUniqueCount})
              </Link>
              <Link to="/wishlist" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                Wishlist ({wishlistCount})
              </Link>
            </>
          )}
          <Link to="/faq" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
            FAQ &amp; Support
          </Link>
          <div className={styles.mobileDivider} />
          {isAuthenticated ? (
            <>
              {isSeller ? (
                <Link to="/dashboard" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                  Seller Dashboard
                </Link>
              ) : (
                <Link to="/orders" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                  My Purchase Orders
                </Link>
              )}
              {isBuyer && (
                <Link to="/offers" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                  My Offers
                </Link>
              )}
              <Link to="/profile" className={styles.mobileLink} onClick={() => setMobileOpen(false)}>
                My Profile
              </Link>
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
    <div className={styles.navbarSpacer} aria-hidden="true" />
    </>
  );
}
