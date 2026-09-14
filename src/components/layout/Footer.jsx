import React from 'react';
import { Link } from 'react-router-dom';
import { Package, Mail, Phone, MapPin, Link2, X as XIcon } from 'lucide-react';
import styles from './Footer.module.css';

export default function Footer() {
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
                <span className={styles.contactItem}>
                  <Mail size={14} /> support@dead2deal.in
                </span>
                <span className={styles.contactItem}>
                  <Phone size={14} /> +91 98100 XXXXX
                </span>
                <span className={styles.contactItem}>
                  <MapPin size={14} /> New Delhi, India
                </span>
              </div>
              <div className={styles.socials}>
                <a href="#" className={styles.socialLink} aria-label="LinkedIn">
                  <Link2 size={16} />
                </a>
                <a href="#" className={styles.socialLink} aria-label="X (Twitter)">
                  <XIcon size={16} />
                </a>
              </div>
            </div>

            {/* Links columns */}
            <div className={styles.linksCol}>
              <h4 className={styles.colTitle}>Platform</h4>
              <ul className={styles.linkList}>
                <li><Link to="/marketplace" className={styles.footerLink}>Browse Inventory</Link></li>
                <li><Link to="/dashboard" className={styles.footerLink}>Sell Inventory</Link></li>
                <li><Link to="/marketplace" className={styles.footerLink}>All Categories</Link></li>
                <li><Link to="/" className={styles.footerLink}>For Buyers</Link></li>
                <li><Link to="/" className={styles.footerLink}>For Sellers</Link></li>
              </ul>
            </div>

            <div className={styles.linksCol}>
              <h4 className={styles.colTitle}>Company</h4>
              <ul className={styles.linkList}>
                <li><Link to="/" className={styles.footerLink}>About Us</Link></li>
                <li><Link to="/" className={styles.footerLink}>How It Works</Link></li>
                <li><Link to="/" className={styles.footerLink}>Pricing</Link></li>
                <li><Link to="/" className={styles.footerLink}>Blog</Link></li>
                <li><Link to="/" className={styles.footerLink}>Contact Us</Link></li>
              </ul>
            </div>

            <div className={styles.linksCol}>
              <h4 className={styles.colTitle}>Legal</h4>
              <ul className={styles.linkList}>
                <li><Link to="/" className={styles.footerLink}>Privacy Policy</Link></li>
                <li><Link to="/" className={styles.footerLink}>Terms of Service</Link></li>
                <li><Link to="/" className={styles.footerLink}>Cookie Policy</Link></li>
                <li><Link to="/" className={styles.footerLink}>Seller Agreement</Link></li>
                <li><Link to="/" className={styles.footerLink}>Buyer Agreement</Link></li>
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
