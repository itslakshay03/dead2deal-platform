import React, { useState } from 'react';
import Sidebar from './Sidebar';
import DashboardHeader from './DashboardHeader';
import { useAuth } from '../../context/AuthContext';
import styles from './DashboardLayout.module.css';

/**
 * The sidebar and header show the signed-in seller, not a fixed demo company. Fields the
 * account does not have are simply left out rather than filled with placeholder text.
 */
function useSignedInSeller() {
  const { user } = useAuth();
  if (!user) return null;

  // Shown under the account name; a dash told the reader nothing. Defined before it is used:
  // reading it first left the portal on an error page instead of the account's orders.
  const companyLabel =
    (typeof user.company === 'string' && user.company.trim()) ||
    user.companyDetails?.companyName ||
    user.companyDetails?.name ||
    'Company not provided';
  const name = user.name || (companyLabel !== 'Company not provided' ? companyLabel : 'Your business');
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'SE';

  return {
    id: user.id,
    name,
    contactName: user.name || '',
    company: companyLabel,
    initials,
    verified: user.verified ?? false,
    memberSince: user.memberSince || '',
    location: '',
  };
}

export default function DashboardLayout({ children }) {
  const currentSeller = useSignedInSeller();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    if (window.innerWidth <= 1024) {
      setMobileSidebarOpen(prev => !prev);
    } else {
      setSidebarCollapsed(prev => !prev);
    }
  };

  const closeMobileSidebar = () => setMobileSidebarOpen(false);

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <div className={`${styles.sidebarWrapper} ${mobileSidebarOpen ? styles.sidebarWrapperOpen : ''}`}>
        <Sidebar
          seller={currentSeller}
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
        />
      </div>

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div className={styles.overlay} onClick={closeMobileSidebar} aria-hidden="true" />
      )}

      {/* Main area */}
      <div
        className={styles.main}
        style={{ marginLeft: sidebarCollapsed ? 64 : 'var(--sidebar-width)' }}
      >
        <DashboardHeader
          seller={currentSeller}
          onMenuToggle={toggleSidebar}
        />
        <main className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
