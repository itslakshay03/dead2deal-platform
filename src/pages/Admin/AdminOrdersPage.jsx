import React, { useState, useMemo } from 'react';
import { Search, Filter, Eye, ShoppingBag, ShieldCheck, CheckCircle, AlertCircle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import OrderEscrowModal from './components/OrderEscrowModal';
import { getAllOrders, saveOrders } from '../../data/orders';
import styles from './admin.module.css';

const ESCROW_STATUSES = [
  'All Escrow Statuses',
  'Escrow Secured',
  'Escrow Pending',
  'Payout Pending',
  'Payout Released',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState(getAllOrders);
  const [search, setSearch] = useState('');
  const [escrowFilter, setEscrowFilter] = useState('All Escrow Statuses');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const buyerText = (o.buyer?.name || o.buyer?.company || 'BuildRight').toLowerCase();
      const sellerText = (o.seller?.name || o.seller?.company || 'KSB India').toLowerCase();
      const orderId = (o.id || '').toLowerCase();
      const product = (o.items?.[0]?.title || '').toLowerCase();

      const matchSearch =
        buyerText.includes(search.toLowerCase()) ||
        sellerText.includes(search.toLowerCase()) ||
        orderId.includes(search.toLowerCase()) ||
        product.includes(search.toLowerCase());

      const currentEscrow = o.escrowStatus || (o.status === 'Completed' ? 'Payout Released' : 'Escrow Secured');
      const matchEscrow = escrowFilter === 'All Escrow Statuses' || currentEscrow === escrowFilter;

      return matchSearch && matchEscrow;
    });
  }, [orders, search, escrowFilter]);

  const handleReleasePayout = (orderId) => {
    const updated = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          escrowStatus: 'Payout Released',
          status: 'Completed',
          payoutReleasedAt: new Date().toISOString(),
        };
      }
      return o;
    });
    setOrders(updated);
    saveOrders(updated);
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => ({ ...prev, escrowStatus: 'Payout Released', status: 'Completed' }));
    }
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Orders &amp; Escrow Transactions</h1>
          <p className={styles.pageSubtitle}>
            Monitor order fulfillment, carrier delivery tracking, escrow deposits, and payout disbursements.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search transaction ID, buyer, seller..."
                className={styles.searchInput}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className={styles.selectBox}
              value={escrowFilter}
              onChange={e => setEscrowFilter(e.target.value)}
              aria-label="Filter by Escrow Status"
            >
              {ESCROW_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredOrders.length}</strong> active transactions
          </span>
        </div>

        {/* Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Product Item</th>
                <th>Deal Value</th>
                <th>Escrow Status</th>
                <th>Fulfillment</th>
                <th>Carrier / Tracking</th>
                <th style={{ textAlign: 'right' }}>Audit</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No orders match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => {
                  const dealVal = order.pricing?.total || order.totalPrice || 1875000;
                  const escrowStatus = order.escrowStatus || (order.status === 'Completed' ? 'Payout Released' : 'Escrow Secured');

                  return (
                    <tr key={order.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f172a' }}>
                        {order.id}
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>
                          {order.buyer?.name || 'Priya Sharma'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          {order.buyer?.company || 'BuildRight Infra Ltd.'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>
                          {order.seller?.name || 'Raj Mehta'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          {order.seller?.company || 'KSB India Pvt. Ltd.'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 500, color: '#1e293b' }}>
                          {order.items?.[0]?.title || 'Industrial Surplus Lot'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                          Qty: {order.items?.[0]?.quantity || 15} units
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#059669' }}>
                          ₹{Number(dealVal).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${
                          escrowStatus === 'Payout Released' ? styles.badgeSuccess :
                          escrowStatus === 'Escrow Secured' ? styles.badgeInfo :
                          escrowStatus === 'Payout Pending' ? styles.badgeWarning : styles.badgeNeutral
                        }`}>
                          {escrowStatus}
                        </span>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${
                          order.status === 'Completed' ? styles.badgeSuccess :
                          order.status === 'In Transit' || order.status === 'Delivered' ? styles.badgeInfo :
                          order.status === 'Processing Dispatch' ? styles.badgeWarning : styles.badgeNeutral
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#0f172a', display: 'block' }}>
                          {order.tracking?.carrier || 'TCI Freight'}
                        </span>
                        <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#64748b' }}>
                          {order.tracking?.trackingNumber || 'TCI-881203IN'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                          onClick={() => setSelectedOrder(order)}
                          title="Inspect escrow milestone"
                        >
                          <Eye size={12} /> Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>Escrow Clearing Operations • Prototype Ledger</span>
          <span style={{ color: '#64748b' }}>Prototype data; simulated escrow releases do not trigger real banking wires.</span>
        </div>
      </div>

      <OrderEscrowModal
        order={selectedOrder}
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onReleasePayout={handleReleasePayout}
      />
    </AdminLayout>
  );
}
