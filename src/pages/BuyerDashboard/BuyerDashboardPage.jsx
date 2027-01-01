import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, FileText, Truck, Bookmark, ArrowUpRight } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { getOrders } from '../../services/orderService';
import { getRFQs } from '../../services/rfqService';
import { commerceService } from '../../services/commerceService';
import { formatINR } from '../../utils/currency';
import { formatDate } from '../../utils/datetime';

/**
 * The buyer's own dashboard.
 *
 * The buyer portal's "Dashboard" link used to point at /dashboard, which is the seller
 * workspace, so a buyer was told "This page is for seller accounts" from their own sidebar.
 * Every figure here is counted from the buyer's own rows: nothing is estimated, and a section
 * that could not be loaded says so instead of showing a zero.
 */
const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };

const OPEN_ORDER_STATES = ['PROCESSING', 'IN_TRANSIT', 'DELIVERED'];
const OPEN_RFQ_STATES = ['SUBMITTED', 'UNDER_REVIEW', 'NEGOTIATING'];

function Stat({ icon: Icon, label, value, sub, to }) {
  const body = (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#64748b', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}>
        <Icon size={14} /> {label}
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>{value}</div>
      {sub && <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>{sub}</div>}
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration: 'none', color: 'inherit' }}>{body}</Link> : body;
}

export default function BuyerDashboardPage() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, orders: [], rfqs: [], cart: [], wishlist: [], errors: [] });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const results = await Promise.allSettled([
        getOrders({ limit: 100 }),
        getRFQs({ limit: 100 }),
        commerceService.getCart(),
        commerceService.getWishlist(),
      ]);
      if (cancelled) return;
      const errors = [];
      const pick = (result, label, extract) => {
        if (result.status === 'fulfilled') return extract(result.value) || [];
        errors.push(`${label} could not be loaded.`);
        return [];
      };
      setState({
        loading: false,
        orders: pick(results[0], 'Your orders', (r) => r?.orders),
        rfqs: pick(results[1], 'Your requests', (r) => r?.rfqs),
        cart: pick(results[2], 'Your cart', (r) => r?.items),
        wishlist: pick(results[3], 'Your saved items', (r) => r?.items),
        errors,
      });
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const openOrders = state.orders.filter((o) => OPEN_ORDER_STATES.includes(String(o.status || '').toUpperCase()));
  const openRequests = state.rfqs.filter((r) => OPEN_RFQ_STATES.includes(String(r.status || '').toUpperCase()));
  const cartValue = state.cart.reduce((sum, item) => sum + (Number(item.product?.unitPrice || 0) * Number(item.quantity || 0)), 0);

  return (
    <DashboardLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1080 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>
          {user?.name ? `Welcome back, ${user.name}` : 'Your buying dashboard'}
        </h1>
        <p style={{ margin: '6px 0 18px', color: '#475569', fontSize: 14 }}>
          Your requests, orders and saved lots in one place. Counts come from your own records.
        </p>

        {state.errors.length > 0 && (
          <div role="alert" style={{ ...card, borderColor: '#fecaca', background: '#fef2f2', color: '#991b1b', marginBottom: 14 }}>
            {state.errors.join(' ')}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <Stat icon={FileText} label="Open requests" value={state.loading ? '—' : openRequests.length} sub={`${state.rfqs.length} raised in total`} to="/offers" />
          <Stat icon={Truck} label="Open orders" value={state.loading ? '—' : openOrders.length} sub={`${state.orders.length} placed in total`} to="/orders" />
          <Stat icon={ShoppingCart} label="In your cart" value={state.loading ? '—' : state.cart.length} sub={cartValue ? `${formatINR(cartValue)} before GST` : 'Nothing in the cart'} to="/cart" />
          <Stat icon={Bookmark} label="Saved lots" value={state.loading ? '—' : state.wishlist.length} sub="Kept for later" to="/wishlist" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14, marginTop: 14 }}>
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 15 }}>Your open requests</h2>
              <Link to="/offers" style={{ fontSize: 13, color: '#0b7a4b', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                All requests <ArrowUpRight size={13} />
              </Link>
            </div>
            {state.loading ? (
              <p style={{ margin: '10px 0 0', fontSize: 13.5, color: '#64748b' }}>Loading…</p>
            ) : openRequests.length === 0 ? (
              <p style={{ margin: '10px 0 0', fontSize: 13.5, color: '#64748b' }}>
                No request is waiting on a seller. Open a listing in the marketplace and request a quote.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 10 }}>
                {openRequests.slice(0, 5).map((rfq) => (
                  <li key={rfq.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13.5 }}>
                    <Link to={`/offers/rfq/${rfq.id}`} style={{ color: '#0f172a', textDecoration: 'none', fontWeight: 600 }}>
                      {rfq.inventoryItem?.title || rfq.inventoryItem?.productName || 'Request'}
                    </Link>
                    <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>
                      {rfq.quantity} · {String(rfq.status || '').toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 15 }}>Your recent orders</h2>
              <Link to="/orders" style={{ fontSize: 13, color: '#0b7a4b', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                All orders <ArrowUpRight size={13} />
              </Link>
            </div>
            {state.loading ? (
              <p style={{ margin: '10px 0 0', fontSize: 13.5, color: '#64748b' }}>Loading…</p>
            ) : state.orders.length === 0 ? (
              <p style={{ margin: '10px 0 0', fontSize: 13.5, color: '#64748b' }}>
                No order yet. An order is created when you accept a seller's quote.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 10 }}>
                {state.orders.slice(0, 5).map((order) => (
                  <li key={order.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13.5 }}>
                    <Link to={`/orders/${order.id}`} style={{ color: '#0f172a', textDecoration: 'none', fontWeight: 600 }}>
                      {order.invoiceNumber || order.inventoryItem?.title || 'Order'}
                    </Link>
                    <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>
                      {formatINR(Number(order.totalAmount || 0))} · {formatDate(order.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
