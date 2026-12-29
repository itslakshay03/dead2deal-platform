import React, { useState } from 'react';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import styles from './AdminLayout.module.css';

export default function AdminLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleMobile = () => setMobileOpen(p => !p);
  const closeMobile = () => setMobileOpen(false);

  return (
    <div className={styles.layout}>
      {/* Sidebar (desktop fixed, mobile drawer) */}
      <div className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ''}`}>
        <AdminSidebar onLinkClick={closeMobile} />
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className={styles.overlay} onClick={closeMobile} aria-hidden="true" />
      )}

      {/* Main Workspace */}
      <div className={styles.main}>
        <AdminHeader onMenuToggle={toggleMobile} />
        <main className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
