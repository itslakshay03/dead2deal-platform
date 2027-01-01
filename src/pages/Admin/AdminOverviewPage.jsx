import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Package, FileText, ShoppingBag, TrendingUp, ShieldCheck, Clock, ArrowUpRight,
} from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { adminService } from '../../services/adminService';
import styles from './admin.module.css';
import { formatINR } from '../../utils/currency';

/**
 * Platform overview, on the numbers the database actually holds.
 *
 * The prototype drew a GMV time series and a growth percentage from invented data. There
 * is no history table behind either, so they are gone: what is shown here is counted now,
 * and anything the platform cannot yet answer is absent rather than fabricated.
 */
const inr = (n) => `₹${formatINR(n || 0)}`;

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err?.message || 'The dashboard could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const m = data?.metrics || {};

  const kpis = [
    // The parts have to add up to the total: an admin account made 14 read as "4 buyers · 9 sellers".
    { icon: Users, label: 'Accounts', value: m.totalUsers ?? '—', sub: (() => {
      const buyers = m.totalBuyers ?? 0;
      const sellers = m.totalSellers ?? 0;
      const admins = Math.max(0, (m.totalUsers ?? 0) - buyers - sellers);
      return `${buyers} buyers · ${sellers} sellers${admins > 0 ? ` · ${admins} admin${admins === 1 ? '' : 's'}` : ''}`;
    })() },
    { icon: Package, label: 'Active listings', value: m.activeInventory ?? '—', sub: `${m.totalRFQs ?? 0} RFQs raised` },
    { icon: FileText, label: 'Offers', value: m.totalOffers ?? '—', sub: `${m.activeNegotiations ?? 0} in negotiation` },
    { icon: ShoppingBag, label: 'Orders', value: m.totalOrders ?? '—', sub: `${m.activeOrders ?? 0} open · ${m.deliveredOrders ?? 0} delivered · ${m.completedOrders ?? 0} completed` },
    { icon: TrendingUp, label: 'Order value', value: inr(m.transactionValue), sub: m.cancelledOrders
      ? `orders placed, excluding ${m.cancelledOrders} cancelled`
      : 'sum of every order placed' },
    { icon: ShieldCheck, label: 'Active sellers', value: m.activeSellers ?? '—', sub: 'accounts in good standing' },
  ];

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Platform overview</h1>
          <p className={styles.pageSubtitle}>
            What is happening on the platform right now.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          style={{ border: '1px solid #e5e7eb', background: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', margin: '16px 0', fontSize: 14 }}>
          {error}
        </div>
      )}

      {loading && <p style={{ color: '#6b7280', padding: '20px 0' }}>Loading the platform numbers…</p>}

      {!loading && !error && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, margin: '18px 0' }}>
            {kpis.map(({ icon: Icon, label, value, sub }) => (
              <div key={label} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '16px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6b7280', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                  <Icon size={14} /> {label}
                </div>
                <p style={{ margin: '8px 0 2px', fontSize: 26, fontWeight: 800, color: '#0f172a' }}>{value}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>{sub}</p>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 14 }}>
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '16px 18px' }}>
              <h2 style={{ margin: '0 0 10px', fontSize: 15, color: '#0f172a' }}>Newest accounts</h2>
              {(data?.recentUsers || []).length === 0 && <p style={{ color: '#6b7280', fontSize: 13 }}>No accounts yet.</p>}
              {(data?.recentUsers || []).map((u) => (
                <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #f3f4f6', fontSize: 13 }}>
                  <span style={{ color: '#111827', fontWeight: 600 }}>{u.name || u.email}</span>
                  <span style={{ color: '#6b7280' }}>{String(u.role).toLowerCase()}{u.company?.companyName ? ` · ${u.company.companyName}` : ''}</span>
                </div>
              ))}
            </div>

            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '16px 18px' }}>
              <h2 style={{ margin: '0 0 10px', fontSize: 15, color: '#0f172a' }}>Newest orders</h2>
              {(data?.recentOrders || []).length === 0 && <p style={{ color: '#6b7280', fontSize: 13 }}>No orders yet.</p>}
              {(data?.recentOrders || []).map((o) => (
                <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #f3f4f6', fontSize: 13 }}>
                  <span style={{ fontFamily: 'monospace', color: '#6b7280' }}>{o.invoiceNumber || 'Not numbered'}</span>
                  <span style={{ color: '#111827', fontWeight: 600 }}>{inr(o.totalAmount)}</span>
                  <span style={{ color: '#6b7280' }}>{o.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
            <Link to="/admin/kyc" style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              Verification queue <ArrowUpRight size={13} />
            </Link>
            <Link to="/admin/audit-logs" style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              Audit log <ArrowUpRight size={13} />
            </Link>
            <span style={{ color: '#6b7280', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={13} /> Refresh to see the latest
            </span>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
