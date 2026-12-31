import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, Plus } from 'lucide-react';
import { recentListings } from '../../../data/dashboard';
import ConditionBadge from '../../../components/ui/ConditionBadge';
import styles from './RecentInventory.module.css';

function formatCurrency(v) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  return `₹${v.toLocaleString('en-IN')}`;
}

const statusConfig = {
  'Live':         { bg: '#dcfce7', color: '#15803d' },
  'Under Review': { bg: '#fef3c7', color: '#92400e' },
  'Sold':         { bg: '#f3f4f6', color: '#6b7280' },
};

export default function RecentInventory() {
  const navigate = useNavigate();

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2 className={styles.cardTitle}>Recent Inventory</h2>
          <p className={styles.cardSubtitle}>Your most recent listings</p>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.viewAllBtn}
            onClick={() => navigate('/inventory')}
          >
            View All <ArrowRight size={12} />
          </button>
          <button
            className={styles.addBtn}
            onClick={() => navigate('/inventory/new')}
          >
            <Plus size={13} /> Add
          </button>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Product</th>
              <th className={styles.th}>Condition</th>
              <th className={styles.th}>Qty</th>
              <th className={styles.th}>Value</th>
              <th className={styles.th}>Age</th>
              <th className={styles.th}>Status</th>
              <th className={styles.th}></th>
            </tr>
          </thead>
          <tbody>
            {recentListings.map(item => {
              const sc = statusConfig[item.status] || statusConfig['Under Review'];
              return (
                <tr key={item.id} className={styles.tr}>
                  <td className={styles.td}>
                    <div className={styles.productCell}>
                      <img
                        src={item.image}
                        alt={item.product}
                        className={styles.productImg}
                        width={36}
                        height={36}
                        loading="lazy"
                        decoding="async"
                        onError={e => { e.target.style.display = 'none'; }}
                      />
                      <div>
                        <p className={styles.productName}>{item.product}</p>
                        <span className={styles.productCat}>{item.category}</span>
                      </div>
                    </div>
                  </td>
                  <td className={styles.td}>
                    <ConditionBadge condition={item.condition} showLabel={false} size="sm" />
                  </td>
                  <td className={styles.td}>
                    <span className={styles.qtyCell}>{item.quantity} {item.quantityUnit}</span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.valueCell}>{formatCurrency(item.value)}</span>
                  </td>
                  <td className={styles.td}>
                    <span
                      className={styles.ageCell}
                      style={{ color: item.inventoryAge > 90 ? '#b91c1c' : item.inventoryAge > 60 ? '#92400e' : '#374151' }}
                    >
                      {item.inventoryAge}d
                    </span>
                  </td>
                  <td className={styles.td}>
                    <span
                      className={styles.statusBadge}
                      style={{ background: sc.bg, color: sc.color }}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <button
                      className={styles.viewBtn}
                      onClick={() => navigate('/inventory')}
                      title="View in Inventory"
                    >
                      <Eye size={13} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
