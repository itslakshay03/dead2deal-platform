import React from 'react';
import { Link } from 'react-router-dom';
import { Package, Mail, MapPin, Link2, X as XIcon } from 'lucide-react';
import { CONTACT, mailto } from '../../config/contact';
import { useAuth } from '../../context/AuthContext';
import styles from './Footer.module.css';

// Empty until the client's own profiles exist: the platform has no social accounts yet.
const SOCIAL_LINKS = [];

export default function Footer() {
  const { isSeller, isBuyer } = useAuth();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className={styles.container}>
          <div className={styles.grid}>
            {/* Brand column */}
            <div className={styles.brandCol}>
              <Link to="/" className={styles.logo}>
                <div className={styles.logoIcon}>
                  <Package size={18} strokeWidth={2.5} />
                </div>
                <span className={styles.logoName}>Dead2Deal</span>
              </Link>
              <p className={styles.brandDesc}>
                India's trusted B2B platform for buying and selling surplus, slow-moving and excess inventory with intelligent market insights.
              </p>
              <div className={styles.contactInfo}>
                <a className={styles.contactItem} href={mailto()}>
                  <Mail size={14} /> {CONTACT.email}
                </a>
                <span className={styles.contactItem}>
                  <MapPin size={14} /> New Delhi, India
                </span>
              </div>
              {/* No social accounts exist yet, and a link that goes nowhere is worse than no link:
                  these render only when the client's profile URLs are configured. */}
              {SOCIAL_LINKS.length > 0 && (
                <div className={styles.socials}>
                  {SOCIAL_LINKS.map((social) => (
                    <a key={social.label} href={social.href} className={styles.socialLink} aria-label={social.label} rel="noreferrer noopener" target="_blank">
                      {social.icon === 'linkedin' ? <Link2 size={16} /> : <XIcon size={16} />}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Links columns */}
            <div className={styles.linksCol}>
              <h2 className={styles.colTitle}>Platform</h2>
              <ul className={styles.linkList}>
                {!isSeller && <li><Link to="/marketplace" className={styles.footerLink}>Browse Inventory</Link></li>}
                {!isBuyer && <li><Link to="/dashboard" className={styles.footerLink}>Sell Inventory</Link></li>}
                {!isSeller && <li><Link to="/cart" className={styles.footerLink}>Procurement Cart</Link></li>}
                {!isSeller && <li><Link to="/wishlist" className={styles.footerLink}>Saved Watchlist</Link></li>}
                <li><Link to="/orders" className={styles.footerLink}>Order Tracking</Link></li>
              </ul>
            </div>

            <div className={styles.linksCol}>
              <h2 className={styles.colTitle}>Company</h2>
              <ul className={styles.linkList}>
                <li><Link to="/about" className={styles.footerLink}>About Us</Link></li>
                <li><Link to="/how-it-works" className={styles.footerLink}>How It Works</Link></li>
                <li><Link to="/resources" className={styles.footerLink}>Knowledge Hub</Link></li>
                <li><Link to="/faq" className={styles.footerLink}>FAQ &amp; Escrow</Link></li>
                <li><Link to="/contact" className={styles.footerLink}>Contact Operations</Link></li>
              </ul>
            </div>

            <div className={styles.linksCol}>
              <h2 className={styles.colTitle}>Legal</h2>
              <ul className={styles.linkList}>
                <li><Link to="/privacy" className={styles.footerLink}>Privacy Policy</Link></li>
                <li><Link to="/terms" className={styles.footerLink}>Terms of Service</Link></li>
                <li><Link to="/refund-policy" className={styles.footerLink}>Refund &amp; Cancellation</Link></li>
                <li><Link to="/returns" className={styles.footerLink}>Returns</Link></li>
                <li><Link to="/shipping" className={styles.footerLink}>Shipping &amp; Delivery</Link></li>
                <li><Link to="/cookies" className={styles.footerLink}>Cookies</Link></li>
                <li><Link to="/grievance" className={styles.footerLink}>Grievance Officer</Link></li>
                <li><Link to="/privacy#commercial-confidentiality" className={styles.footerLink}>Data Protection</Link></li>
                {!isBuyer && <li><Link to="/terms#seller-terms" className={styles.footerLink}>Seller Terms</Link></li>}
                {!isSeller && <li><Link to="/terms#buyer-terms" className={styles.footerLink}>Buyer Terms</Link></li>}
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.footerBottom}>
        <div className={styles.container}>
          <span className={styles.copyright}>
            © {new Date().getFullYear()} Dead2Deal Technologies Pvt. Ltd. All rights reserved.
          </span>
          <span className={styles.tagline}>Turn Dead Stock into Live Deals. 🇮🇳</span>
        </div>
      </div>
    </footer>
  );
}
