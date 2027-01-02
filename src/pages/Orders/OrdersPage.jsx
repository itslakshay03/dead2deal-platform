import { sellerPayout } from '../../utils/money';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { getOrders, updateOrderStatus, downloadInvoice, cancelOrder } from '../../services/orderService';
import {
  getPaymentConfig, listPayments, createPaymentIntent, simulatePayment, releasePayment,
} from '../../services/paymentService';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';
import { formatINR } from '../../utils/currency';

const inr = (n) => `₹${formatINR(n || 0)}`;

const STATUS_STYLES = {
  PROCESSING: { bg: '#eff6ff', color: '#1d4ed8' },
  IN_TRANSIT: { bg: '#fef3c7', color: '#b45309' },
  DELIVERED: { bg: '#ecfdf5', color: '#047857' },
  COMPLETED: { bg: '#ecfdf5', color: '#047857' },
  CANCELLED: { bg: '#fef2f2', color: '#b91c1c' },
};

const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };
// The header cells carry the same side padding as the body cells: with none, "QTY" and "TOTAL"
// ran into each other and read as one word at 1280.
const th = { textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.4, padding: '0 5px 8px' };
// Numbers, ids and badges must not break mid-token: "₹22,420.0 / 0" and "CANCELLE / D" were the
// result of wrapping every cell anywhere. Only the item title is allowed to wrap.
const td = { padding: '11px 5px', borderTop: '1px solid #f3f4f6', fontSize: 14, color: '#111827', verticalAlign: 'top', whiteSpace: 'nowrap' };
const tdWrap = { ...td, whiteSpace: 'normal', overflowWrap: 'anywhere', minWidth: 96 };
// The action column used to be pinned to the right edge with position:sticky. Once the table was
// wider than its card that pin sat on top of the payment and placed cells and cut their headers
// ("P…"), so the pin is gone: the whole row scrolls together inside the card instead.
const thAction = { ...th, paddingLeft: 10 };
const tdAction = { ...td, paddingLeft: 10 };
const actionStack = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 };

export default function OrdersPage() {
  const { isSeller, isAdmin } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [payments, setPayments] = useState({});
  const [payMode, setPayMode] = useState('test');
  const [notice, setNotice] = useState('');
  // The dispatch details belong to the move itself: the API has always taken a carrier and a
  // tracking number on a status change, but this list sent only the status, so an order that never
  // had tracking had no way to get any from the seller's screens.
  const [dispatch, setDispatch] = useState(null);

  const load = useCallback(async () => {
    try {
      const [res, paymentRows, config] = await Promise.all([
        getOrders({ limit: 100 }),
        listPayments().catch(() => []),
        getPaymentConfig().catch(() => ({ mode: 'test' })),
      ]);
      setPayments(Object.fromEntries(paymentRows.map((p) => [p.orderId, p])));
      setPayMode(config?.mode || 'test');
      setOrders(res.orders || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Your orders could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openDispatch = (order, status) => {
    setError('');
    setNotice('');
    setDispatch({
      orderId: order.id,
      status,
      carrier: order.carrier || '',
      trackingNumber: order.trackingNumber || '',
      busy: false,
      error: '',
    });
  };

  const confirmDispatch = async () => {
    if (!dispatch) return;
    const carrier = dispatch.carrier.trim();
    const trackingNumber = dispatch.trackingNumber.trim();
    // Only what was filled in is sent: an empty field must not clear a number already on record
    // when the seller is only moving the order along.
    const body = { status: dispatch.status };
    if (carrier) body.carrier = carrier;
    if (trackingNumber) body.trackingNumber = trackingNumber;
    setDispatch((d) => ({ ...d, busy: true, error: '' }));
    try {
      await updateOrderStatus(dispatch.orderId, body);
      const label = dispatch.status === 'DELIVERED' ? 'delivered' : 'in transit';
      setDispatch(null);
      setNotice(`Order marked ${label}.`);
      await load();
    } catch (err) {
      setDispatch((d) => (d ? { ...d, busy: false, error: err?.message || 'The order could not be updated.' } : d));
    }
  };

  const payFor = (order) => payments[order.id] || null;

  // A buyer is not offered Cancel on an order whose money has been captured. The detail page
  // already hides it; the list row still rendered it, so the list invited a cancel the API refuses.
  const capturedPaymentStatuses = ['PAID', 'HELD', 'RELEASED', 'REFUNDED'];
  const moneyCaptured = (order) => capturedPaymentStatuses.includes(String(payFor(order)?.status || '').toUpperCase())
    || ['ESCROW_SECURED', 'PAYOUT_PENDING', 'PAYOUT_RELEASED'].includes(String(order?.escrowStatus || ''));

  const startPayment = async (order) => {
    setBusyId(order.id);
    setError('');
    setNotice('');
    try {
      // The browser sends the order id; the server prices the intent from the order it stored.
      await createPaymentIntent(order.id);
      await load();
      setNotice(
        payMode === 'test'
          ? 'Payment started in test mode. No real money moves: press "Demo payment (test mode)" on the order to send the gateway confirmation.'
          : 'Payment started. Complete it in the gateway window that just opened.'
      );
    } catch (err) {
      setError(err?.message || 'The payment could not be started.');
    } finally {
      setBusyId('');
    }
  };

  const simulate = async (payment) => {
    setBusyId(payment.orderId);
    setError('');
    try {
      await simulatePayment(payment.id);
      await load();
      setNotice('Test-mode confirmation received. The funds are now held by the platform until delivery is confirmed.');
    } catch (err) {
      setError(err?.message || 'The test confirmation could not be sent.');
    } finally {
      setBusyId('');
    }
  };

  const release = async (payment) => {
    setBusyId(payment.orderId);
    setError('');
    try {
      const res = await releasePayment(payment.id);
      await load();
      const net = res?.payout?.net;
      setNotice(
        net != null
          ? `Delivery confirmed. ₹${Number(net).toLocaleString('en-IN')} is released to the seller after the platform fee.`
          : 'Delivery confirmed and the funds were released.'
      );
    } catch (err) {
      setError(err?.message || 'The funds could not be released.');
    } finally {
      setBusyId('');
    }
  };

  const confirmDelivery = async (order) => {
    setBusyId(order.id);
    setError('');
    try {
      await updateOrderStatus(order.id, { status: 'COMPLETED' });
      const payment = payFor(order);
      if (payment && payment.status === 'HELD') {
        await release(payment);
      } else {
        await load();
      }
    } catch (err) {
      setError(err?.message || 'Delivery could not be confirmed.');
      setBusyId('');
    }
  };

  const counterparty = (order) => {
    const party = isSeller ? order.buyer : order.seller;
    if (!party) return '—';
    return party.company?.companyName || party.name || party.email;
  };

  // The operations desk has its own orders screen. An admin who opened /orders (a link in the
  // seller portal, a bookmark, a pasted URL) was shown the seller workspace with the seller
  // sidebar and seller actions, which is not their account's screen.
  if (isAdmin) return <Navigate to="/admin/orders" replace />;

  return (
    <DashboardLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1200 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>
          {isSeller ? 'Orders received' : 'Your orders'}
        </h1>
        <p style={{ color: '#6b7280', margin: '4px 0 20px', fontSize: 14 }}>
          {isSeller
            ? 'Orders buyers placed on your listings.'
            : 'The orders you have placed.'}
        </p>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
            {error}
          </div>
        )}

        {notice && (
          <div role="status" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14 }}>
            {notice}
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
            {/* Fixed layout with a minimum width: the status and payment cells used to run into the
                quantity and total columns on a narrow window, which read as "QTYTOTAL". */}
            <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 700, borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'auto' }}>
              <thead>
                <tr>
                  <th style={th}>Order</th>
                  <th style={th}>{isSeller ? 'Buyer' : 'Seller'}</th>
                  <th style={th}>Item</th>
                  <th style={th}>Qty</th>
                  <th style={th}>Total</th>
                  {isSeller && <th style={th}>Payout</th>}
                  <th style={th}>Status</th>
                  <th style={th}>Payment</th>
                  <th style={thAction}>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const style = STATUS_STYLES[order.status] || STATUS_STYLES.PROCESSING;
                  return (
                    <tr key={order.id}>
                      <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>
                        <Link to={`/orders/${order.id}`} style={{ color: '#059669', fontWeight: 700, textDecoration: 'none' }}>
                          {order.invoiceNumber || `#${order.id.slice(0, 8)}`}
                        </Link>
                        {/* A buyer reads one row at a time, so the placed date sits under the
                            number instead of taking a column of its own: at 1280 the extra
                            column pushed the row wider than the card. */}
                        <div style={{ fontFamily: 'inherit', color: '#6b7280', fontSize: 11.5, marginTop: 3 }}>
                          {formatDate(order.createdAt)}
                        </div>
                        {/* The invoice was only reachable by typing its URL. It sits with the order
                            number rather than in the action column, where a third button pushed the
                            row past the card at 1280. */}
                        <button
                          type="button"
                          onClick={() => downloadInvoice(order.id, order.invoiceNumber).catch(() => null)}
                          disabled={busyId === order.id}
                          style={{ display: 'block', border: 'none', background: 'none', padding: 0, marginTop: 3, fontFamily: 'inherit', fontSize: 11.5, fontWeight: 700, color: '#047857', textDecoration: 'underline', cursor: 'pointer' }}
                        >
                          Invoice
                        </button>
                      </td>
                      <td style={tdWrap}>{counterparty(order)}</td>
                      <td style={tdWrap}>{order.inventoryItem?.title || order.inventoryItem?.productName || '—'}</td>
                      <td style={td}>
                        {order.quantity}
                        {order.inventoryItem?.unit ? ` ${order.inventoryItem.unit}` : ''}
                      </td>
                      <td style={{ ...td, fontWeight: 700 }}>{inr(order.totalAmount)}</td>
                      {isSeller && (
                        <td style={td}>
                          {(() => {
                            const payout = sellerPayout(order);
                            return payout !== null
                              ? inr(payout)
                              // Capped and wrapping: the cell is nowrap like the rest of the row, so an
                              // unbroken sentence here widened the table past the viewport and pushed
                              // the action buttons off the card.
                              : <span style={{ color: '#9ca3af', fontSize: 12, display: 'inline-block', maxWidth: 150, whiteSpace: 'normal' }}>Commission rate not configured — contact the platform</span>;
                          })()}
                        </td>
                      )}
                      <td style={td}>
                        <span style={{ background: style.bg, color: style.color, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700 }}>
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={td}>
                        {(() => {
                          const payment = payFor(order);
                          if (!payment) return <span style={{ color: '#9ca3af', fontSize: 12 }}>Not started</span>;
                          const tone = {
                            PENDING: { bg: '#fef3c7', color: '#92400e' },
                            PAID: { bg: '#dbeafe', color: '#1e40af' },
                            HELD: { bg: '#e0f2fe', color: '#075985' },
                            RELEASED: { bg: '#dcfce7', color: '#166534' },
                            REFUNDED: { bg: '#ede9fe', color: '#5b21b6' },
                            FAILED: { bg: '#fee2e2', color: '#991b1b' },
                          }[payment.status] || { bg: '#f3f4f6', color: '#374151' };
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <span style={{ background: tone.bg, color: tone.color, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, alignSelf: 'flex-start' }}>
                                {payment.status === 'HELD' ? 'Held by platform' : payment.status.toLowerCase()}
                              </span>
                              <span style={{ fontSize: 11, color: '#9ca3af' }}>{inr(payment.amount)}</span>
                              {!isSeller && payment.status === 'PENDING' && payMode === 'test' && (
                                <span style={{ fontSize: 11, color: '#92400e' }}>Demo, no charge</span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td style={tdAction}>
                        <div style={actionStack}>
                        {isSeller && ['PROCESSING', 'IN_TRANSIT'].includes(order.status) && (
                          dispatch?.orderId === order.id ? (
                            // 170, not 215: at 1280 the action column was 40px wider than the
                            // card, so the Cancel button sat on the card's edge. The buttons wrap
                            // under each other when the column is this narrow.
                            <div id={`dispatch-form-${order.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 170 }}>
                              <label style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 600 }}>
                                Carrier
                                <input
                                  id="dispatch-carrier"
                                  value={dispatch.carrier}
                                  onChange={(e) => setDispatch((d) => ({ ...d, carrier: e.target.value, error: '' }))}
                                  placeholder="Delhivery, Blue Dart…"
                                  style={{ display: 'block', width: '100%', marginTop: 3, padding: '5px 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                                />
                              </label>
                              <label style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 600 }}>
                                Tracking number
                                <input
                                  id="dispatch-tracking-number"
                                  value={dispatch.trackingNumber}
                                  onChange={(e) => setDispatch((d) => ({ ...d, trackingNumber: e.target.value, error: '' }))}
                                  placeholder="AWB number"
                                  style={{ display: 'block', width: '100%', marginTop: 3, padding: '5px 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                                />
                              </label>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  id="dispatch-confirm"
                                  onClick={confirmDispatch}
                                  disabled={dispatch.busy}
                                  style={{ border: '1px solid #047857', background: dispatch.busy ? '#94a3b8' : '#047857', color: '#fff', borderRadius: 8, padding: '5px 10px', fontWeight: 700, cursor: dispatch.busy ? 'default' : 'pointer', fontSize: 12.5 }}
                                >
                                  {dispatch.busy ? 'Saving…' : dispatch.status === 'DELIVERED' ? 'Confirm delivered' : 'Confirm in transit'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDispatch(null)}
                                  disabled={dispatch.busy}
                                  style={{ border: '1px solid #e5e7eb', background: '#fff', color: '#0f172a', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontSize: 12.5 }}
                                >
                                  Cancel
                                </button>
                              </div>
                              {/* Wrapped, not one long line: the sentence is wider than the action
                                  column, and a nowrap line pushed the table past the card so its
                                  second half was cut off at the right edge at 1280. */}
                              <span style={{ fontSize: 11, color: '#9ca3af', lineHeight: 1.35, whiteSpace: 'normal', maxWidth: 170 }}>
                                Optional. The buyer sees these on the order and can track the parcel.
                              </span>
                              {dispatch.error && <span role="alert" style={{ fontSize: 11.5, color: '#b91c1c' }}>{dispatch.error}</span>}
                            </div>
                          ) : (
                            <button
                              type="button"
                              id={`mark-${order.status === 'PROCESSING' ? 'in-transit' : 'delivered'}-${order.id}`}
                              onClick={() => openDispatch(order, order.status === 'PROCESSING' ? 'IN_TRANSIT' : 'DELIVERED')}
                              disabled={busyId === order.id}
                              style={{ border: '1px solid #059669', background: '#fff', color: '#059669', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}
                            >
                              {order.status === 'PROCESSING' ? 'Mark in transit' : 'Mark delivered'}
                            </button>
                          )
                        )}
                        {!isSeller && order.status === 'DELIVERED' && (
                          <button onClick={() => confirmDelivery(order)} disabled={busyId === order.id}
                            style={{ border: '1px solid #059669', background: '#fff', color: '#059669', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Confirm received
                          </button>
                        )}
                        {isSeller && ['DELIVERED', 'COMPLETED'].includes(order.status) && (
                          <Link
                            to={`/orders/${order.id}`}
                            style={{ color: '#059669', fontWeight: 700, textDecoration: 'none', fontSize: 12 }}
                          >
                            Dispatch details
                          </Link>
                        )}
                        {((isSeller && order.status === 'CANCELLED')
                          || (!isSeller && ['COMPLETED', 'CANCELLED'].includes(order.status))) && (
                          <span style={{ color: '#9ca3af', fontSize: 12 }}>No action</span>
                        )}
                        {!isSeller && !payFor(order) && order.status !== 'CANCELLED' && (
                          <button onClick={() => startPayment(order)} disabled={busyId === order.id}
                            style={{ border: '1px solid #059669', background: '#047857', color: '#fff', borderRadius: 8, padding: '5px 10px', fontWeight: 700, cursor: 'pointer' }}>
                            Pay now
                          </button>
                        )}
                        {!isSeller && payFor(order)?.status === 'PENDING' && payMode === 'test' && (
                          <button onClick={() => simulate(payFor(order))} disabled={busyId === order.id}
                            style={{ border: '1px solid #92400e', background: '#fff', color: '#92400e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Confirm demo payment
                          </button>
                        )}
                        {!isSeller && payFor(order)?.status === 'HELD' && ['DELIVERED', 'COMPLETED'].includes(order.status) && (
                          <button onClick={() => release(payFor(order))} disabled={busyId === order.id}
                            style={{ border: '1px solid #059669', background: '#fff', color: '#059669', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Release payment
                          </button>
                        )}
                        {!isSeller && order.status === 'PROCESSING' && !moneyCaptured(order) && (
                          <button onClick={() => cancelOrder(order.id)} disabled={busyId === order.id}
                            style={{ border: '1px solid #e5e7eb', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer' }}>
                            Cancel
                          </button>
                        )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
