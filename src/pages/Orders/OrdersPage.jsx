import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { getOrders, updateOrderStatus } from '../../services/orderService';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const STATUS_STYLES = {
  PROCESSING: { bg: '#eff6ff', color: '#1d4ed8' },
  IN_TRANSIT: { bg: '#fef3c7', color: '#b45309' },
  DELIVERED: { bg: '#ecfdf5', color: '#047857' },
  COMPLETED: { bg: '#ecfdf5', color: '#047857' },
  CANCELLED: { bg: '#fef2f2', color: '#b91c1c' },
};

const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };
const th = { textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.4, paddingBottom: 8 };
const td = { padding: '12px 0', borderTop: '1px solid #f3f4f6', fontSize: 14, color: '#111827', verticalAlign: 'top' };

export default function OrdersPage() {
  const { isSeller } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getOrders({ limit: 100 });
      setOrders(res.orders || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Your orders could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (id, status) => {
    setBusyId(id);
    try {
      await updateOrderStatus(id, { status });
      await load();
    } catch (err) {
      setError(err.message || 'The order could not be updated.');
    } finally {
      setBusyId('');
    }
  };

  const counterparty = (order) => {
    const party = isSeller ? order.buyer : order.seller;
    if (!party) return '—';
    return party.company?.companyName || party.name || party.email;
  };

  return (
    <DashboardLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1200 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>
          {isSeller ? 'Orders received' : 'Your orders'}
        </h1>
        <p style={{ color: '#6b7280', margin: '4px 0 20px', fontSize: 14 }}>
          {isSeller
            ? 'Orders buyers placed on your listings. Totals are the ones the server priced.'
            : 'Orders you placed. Totals were calculated by the platform, not by your browser.'}
        </p>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading && <p style={{ color: '#6b7280' }}>Loading orders…</p>}

        {!loading && orders.length === 0 && (
          <div style={{ ...card, textAlign: 'center', padding: '40px 20px' }}>
            <Package size={28} style={{ color: '#9ca3af' }} />
            <h3 style={{ margin: '10px 0 4px', color: '#0f172a' }}>No orders yet</h3>
            <p style={{ color: '#6b7280', margin: '0 0 14px', fontSize: 14 }}>
              {isSeller
                ? 'When a buyer places an order on one of your listings it appears here.'
                : 'Browse the marketplace and place your first order.'}
            </p>
            {!isSeller && (
              <Link to="/marketplace" style={{ color: '#059669', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                Browse listings <ArrowRight size={14} />
              </Link>
            )}
          </div>
        )}

        {orders.length > 0 && (
          <div style={card}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={th}>Order</th>
                  <th style={th}>{isSeller ? 'Buyer' : 'Seller'}</th>
                  <th style={th}>Item</th>
                  <th style={th}>Qty</th>
                  <th style={th}>Total</th>
                  <th style={th}>Status</th>
                  <th style={th}>Placed</th>
                  <th style={th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const style = STATUS_STYLES[order.status] || STATUS_STYLES.PROCESSING;
                  return (
                    <tr key={order.id}>
                      <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>#{order.id.slice(0, 8)}</td>
                      <td style={td}>{counterparty(order)}</td>
                      <td style={td}>{order.inventoryItem?.title || order.inventoryItem?.productName || '—'}</td>
                      <td style={td}>{order.quantity}</td>
                      <td style={{ ...td, fontWeight: 700 }}>{inr(order.totalAmount)}</td>
                      <td style={td}>
                        <span style={{ background: style.bg, color: style.color, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700 }}>
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ ...td, color: '#6b7280' }}>
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </td>
                      <td style={td}>
                        {isSeller && order.status === 'PROCESSING' && (
                          <button onClick={() => changeStatus(order.id, 'IN_TRANSIT')} disabled={busyId === order.id}
                            style={{ border: '1px solid #059669', background: '#fff', color: '#059669', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Mark in transit
                          </button>
                        )}
                        {isSeller && order.status === 'IN_TRANSIT' && (
                          <button onClick={() => changeStatus(order.id, 'DELIVERED')} disabled={busyId === order.id}
                            style={{ border: '1px solid #059669', background: '#fff', color: '#059669', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Mark delivered
                          </button>
                        )}
                        {!isSeller && order.status === 'DELIVERED' && (
                          <button onClick={() => changeStatus(order.id, 'COMPLETED')} disabled={busyId === order.id}
                            style={{ border: '1px solid #059669', background: '#fff', color: '#059669', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Confirm received
                          </button>
                        )}
                        {((isSeller && ['DELIVERED', 'COMPLETED', 'CANCELLED'].includes(order.status)) ||
                          (!isSeller && ['COMPLETED', 'CANCELLED'].includes(order.status))) && (
                          <span style={{ color: '#9ca3af', fontSize: 12 }}>No action</span>
                        )}
                        {!isSeller && order.status === 'PROCESSING' && (
                          <button onClick={() => changeStatus(order.id, 'CANCELLED')} disabled={busyId === order.id}
                            style={{ border: '1px solid #e5e7eb', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
