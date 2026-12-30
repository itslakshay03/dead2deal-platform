import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Circle, Clock3, Package, Truck } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getOrderById } from '../../services/orderService';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const STATUS_LABEL = {
  PROCESSING: 'Order placed',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const STATUS_STYLE = {
  PROCESSING: { bg: '#eff6ff', color: '#1d4ed8' },
  IN_TRANSIT: { bg: '#fef3c7', color: '#b45309' },
  DELIVERED: { bg: '#ecfdf5', color: '#047857' },
  COMPLETED: { bg: '#ecfdf5', color: '#047857' },
  CANCELLED: { bg: '#fef2f2', color: '#b91c1c' },
};

const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };

const when = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });

/**
 * One order, with the history of what happened to it.
 *
 * The timeline is the order's recorded status changes, oldest first. It shows only what the
 * platform actually recorded: if a step was never recorded, it is not drawn.
 */
export default function OrderDetailPage() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, order: null, error: '' });

  useEffect(() => {
    let cancelled = false;
    getOrderById(id)
      .then((order) => { if (!cancelled) setState({ loading: false, order, error: '' }); })
      .catch((err) => { if (!cancelled) setState({ loading: false, order: null, error: err?.message || 'Could not load this order.' }); });
    return () => { cancelled = true; };
  }, [id]);

  const { order, loading, error } = state;

  if (loading) {
    return <DashboardLayout title="Order"><div style={card}>Loading order…</div></DashboardLayout>;
  }

  if (error || !order) {
    return (
      <DashboardLayout title="Order">
        <div style={card}>
          <p style={{ margin: 0, color: '#b91c1c' }}>{error || 'This order could not be found.'}</p>
          <Link to="/orders" style={{ color: '#059669', fontWeight: 700 }}>Back to orders</Link>
        </div>
      </DashboardLayout>
    );
  }

  const events = Array.isArray(order.statusEvents) ? order.statusEvents : [];
  const item = order.inventoryItem || {};
  const badge = STATUS_STYLE[order.status] || STATUS_STYLE.PROCESSING;

  return (
    <DashboardLayout title="Order">
      <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 700, textDecoration: 'none', marginBottom: 14 }}>
        <ArrowLeft size={16} /> All orders
      </Link>

      <div style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>Order #{order.id.slice(0, 8)}</div>
            <h2 style={{ margin: '4px 0 6px', fontSize: 20 }}>{item.title || item.productName || 'Listing'}</h2>
            <div style={{ fontSize: 13, color: '#6b7280' }}>
              {order.quantity} {item.unit || 'units'} · {inr(order.totalAmount)} total
              {order.shippingAddress ? ` · ships to ${order.shippingAddress}` : ''}
            </div>
            <div style={{ fontSize: 13, color: '#374151', marginTop: 6 }}>
              Sold by <strong>{order.seller?.company?.companyName || order.seller?.name || 'the seller'}</strong>
            </div>
          </div>
          <span style={{ background: badge.bg, color: badge.color, borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700 }}>
            {STATUS_LABEL[order.status] || order.status}
          </span>
        </div>
        {(order.carrier || order.trackingNumber) && (
          <div style={{ marginTop: 12, fontSize: 13, color: '#374151', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Truck size={15} />
            {order.carrier || 'Carrier not given'}
            {order.trackingNumber ? ` · ${order.trackingNumber}` : ''}
          </div>
        )}
      </div>

      <div style={card}>
        <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>What happened</h3>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6b7280' }}>
          Recorded status changes for this order, oldest first.
        </p>

        {events.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, color: '#6b7280' }}>
            No status change has been recorded for this order yet. It is currently {String(STATUS_LABEL[order.status] || order.status).toLowerCase()}, placed {when(order.createdAt)}.
          </p>
        ) : (
          <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {events.map((event, index) => {
              const last = index === events.length - 1;
              return (
                <li key={event.id} style={{ display: 'flex', gap: 14, paddingBottom: last ? 0 : 18, position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: last ? '#059669' : '#e5e7eb', color: last ? '#fff' : '#4b5563', flexShrink: 0,
                    }}>
                      {last ? <Check size={14} /> : <Circle size={10} />}
                    </span>
                    {!last && <span style={{ width: 2, flex: 1, background: '#e5e7eb', marginTop: 4 }} />}
                  </div>
                  <div style={{ paddingTop: 2 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                      {STATUS_LABEL[event.status] || event.status}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <Clock3 size={12} /> {when(event.createdAt)}
                      {event.actorRole ? ` · by ${String(event.actorRole).toLowerCase()}` : ''}
                    </div>
                    {event.note && <div style={{ fontSize: 13, color: '#374151', marginTop: 4 }}>{event.note}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div style={{ ...card, marginTop: 16 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Package size={16} /> Listing</h3>
        <div style={{ fontSize: 13.5, color: '#374151' }}>
          <div><strong>{item.title || item.productName || 'Listing'}</strong></div>
          <div style={{ color: '#6b7280', marginTop: 4 }}>
            {item.category || 'Category not given'} · quantity {order.quantity} · {inr(order.totalAmount)}
          </div>
          {item.id && <Link to={`/marketplace/${item.id}`} style={{ color: '#059669', fontWeight: 700, textDecoration: 'none' }}>View listing</Link>}
        </div>
      </div>
    </DashboardLayout>
  );
}
