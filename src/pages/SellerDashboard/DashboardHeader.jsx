import React from 'react';
import { Plus, House, Menu, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../../components/notifications/NotificationBell';
import { useAuth } from '../../context/AuthContext';
import styles from './DashboardHeader.module.css';

function getGreeting() {
  const h = new Date().getHours();
  // 2am is not a morning greeting: the small hours get their own line.
  if (h < 5) return 'Hello';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Good night';
}

export default function DashboardHeader({ seller, onMenuToggle }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const greeting = getGreeting();

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button className={styles.menuBtn} onClick={onMenuToggle} aria-label="Toggle sidebar">
          <Menu size={20} />
        </button>
        <div>
          <h2 className={styles.greeting}>
            {greeting}, <span className={styles.sellerHighlight}>{seller?.contactName || seller?.name || user?.name || 'there'}</span> 👋
          </h2>
          <p className={styles.subtitle}>
            {String(user?.role || '').toLowerCase() === 'buyer'
              ? 'Your orders, quotes and deals in one place.'
              : 'Monitor inventory health, recovery opportunities and buyer activity.'}
          </p>
        </div>
      </div>

      <div className={styles.right}>
        {/* Notifications */}
        <NotificationBell />

        {/* Return to public home page */}
        <button
          className={styles.outlineBtn}
          onClick={() => navigate('/')}
        >
          <House size={14} />
          Home
        </button>

        {/* Back to the catalogue: a signed-in buyer had no way to browse from the portal. */}
        <button
          className={styles.outlineBtn}
          onClick={() => navigate('/marketplace')}
        >
          <ShoppingBag size={14} />
          Marketplace
        </button>

        {/* Add Inventory - sellers only; a buyer has no inventory to add */}
        {String(user?.role || '').toLowerCase() !== 'buyer' && (
          <button
            className={styles.addBtn}
            id="add-inventory-btn"
            onClick={() => navigate('/inventory/new')}
          >
            <Plus size={16} />
            Add Inventory
          </button>
        )}

        {/* Seller avatar */}
        <button
          className={styles.avatarBtn}
          style={{ background: seller?.logoColor || '#059669' }}
          aria-label="Your account"
          title={seller?.name}
          onClick={() => navigate('/profile')}
        >
          {seller?.initials || 'SD'}
        </button>
      </div>
    </header>
  );
}
