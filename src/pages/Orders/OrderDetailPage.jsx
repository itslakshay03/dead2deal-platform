import { sellerPayout } from '../../utils/money';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Circle, Clock3, Package, Truck } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getOrderById, cancelOrder, downloadInvoice, setOrderBuyerGstin, updateOrderStatus } from '../../services/orderService';
import { getPaymentConfig, listPayments, createPaymentIntent, simulatePayment } from '../../services/paymentService';
import { getOrderReviewState, submitReview } from '../../services/reviewService';
import { listDisputes, raiseDispute, addDisputeNote } from '../../services/disputeService';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';
import { useAuth } from '../../context/AuthContext';
import { isValidGstin } from '../../utils/gstin';

// Two decimals: an order total and its GST lines have to agree to the paisa.
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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
  formatDateTime(value);

/**
 * One order, with the history of what happened to it.
 *
 * The timeline is the order's recorded status changes, oldest first. It shows only what the
 * platform actually recorded: if a step was never recorded, it is not drawn.
 */

function Row({ label, value, strong }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
      <span style={{ color: strong ? '#0f172a' : '#374151', fontWeight: strong ? 700 : 400 }}>{label}</span>
      <span style={{ color: '#0f172a', fontWeight: strong ? 700 : 500 }}>{value}</span>
    </div>
  );
}

export default function OrderDetailPage() {
  const { user, isAdmin } = useAuth();

  const { id } = useParams();
  const [state, setState] = useState({ loading: true, order: null, error: '' });

  const loadOrder = useCallback(async () => {
    const order = await getOrderById(id);
    setState({ loading: false, order, error: '' });
    return order;
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    getOrderById(id)
      .then((order) => { if (!cancelled) setState({ loading: false, order, error: '' }); })
      .catch((err) => { if (!cancelled) setState({ loading: false, order: null, error: err?.message || 'Could not load this order.' }); });
    return () => { cancelled = true; };
  }, [id]);

  // Paying used to live only on the order list row, so a buyer who opened the order - the page
  // they land on from an email or a link - had no way to pay it.
  const [payState, setPayState] = useState({ payment: null, mode: 'test', busy: false, error: null, notice: null });
  // The buyer's GSTIN for this invoice: optional, and only the buyer can give it.
  const [gstinState, setGstinState] = useState({ value: null, busy: false, message: null, error: null });
  const [disputes, setDisputes] = useState([]);
  const [cancelState, setCancelState] = useState({ busy: false, error: '', done: false, confirm: false });
  const [invoiceState, setInvoiceState] = useState({ busy: false, error: '' });
  // Dispatch details could only be entered once, while a seller moved the order: a number typed
  // wrongly stayed on the record for good because nothing in the seller's screens offered to
  // correct it.
  const [trackState, setTrackState] = useState({ open: false, carrier: '', trackingNumber: '', busy: false, error: '', notice: '' });
  const [disputeForm, setDisputeForm] = useState({ open: false, reason: '', description: '', sending: false, message: '' });
  // Whoever a dispute is raised against has to be able to answer it from the order page.
  const [disputeReplies, setDisputeReplies] = useState({});
  const [replyBusy, setReplyBusy] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [reviewState, setReviewState] = useState({ loading: true, canReview: false, myReview: null });
  const [form, setForm] = useState({ rating: 0, comment: '', sending: false, message: '' });

  useEffect(() => {
    if (!id) return;
    getOrderReviewState(id)
      .then((res) => setReviewState({ loading: false, canReview: Boolean(res?.canReview), myReview: res?.myReview || null }))
      .catch(() => setReviewState({ loading: false, canReview: false, myReview: null }));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    listDisputes({ orderId: id }).then(setDisputes).catch(() => setDisputes([]));
    Promise.all([listPayments().catch(() => []), getPaymentConfig().catch(() => ({ mode: 'test' }))])
      .then(([rows, config]) => {
        const mine = (rows || []).find((p) => p.orderId === id) || null;
        setPayState((s2) => ({ ...s2, payment: mine, mode: config?.mode === 'live' ? 'live' : 'test' }));
      })
      .catch(() => null);
  }, [id]);

  const sendDisputeReply = async (dispute) => {
    const body = (disputeReplies[dispute.id] || '').trim();
    if (!body) return;
    setReplyBusy(dispute.id);
    setReplyMessage('');
    try {
      const res = await addDisputeNote(dispute.id, body);
      const notes = res?.notes || [];
      setDisputes((list) => list.map((d) => (d.id === dispute.id ? { ...d, notes } : d)));
      setDisputeReplies((r) => ({ ...r, [dispute.id]: '' }));
      setReplyMessage('Reply sent. An admin sees it on the case.');
    } catch (err) {
      setReplyMessage(err?.message || 'The reply could not be sent.');
    } finally {
      setReplyBusy(null);
    }
  };

  const submitDispute = async () => {
    if (!disputeForm.reason.trim()) {
      setDisputeForm((f) => ({ ...f, message: 'Say what went wrong first.' }));
      return;
    }
    setDisputeForm((f) => ({ ...f, sending: true, message: '' }));
    try {
      await raiseDispute({ orderId: id, reason: disputeForm.reason, description: disputeForm.description });
      const fresh = await listDisputes({ orderId: id });
      setDisputes(fresh);
      setDisputeForm({ open: false, reason: '', description: '', sending: false, message: '' });
    } catch (err) {
      setDisputeForm((f) => ({ ...f, sending: false, message: err?.message || 'Could not raise the dispute.' }));
    }
  };

  const sendReview = async () => {
    if (!form.rating) { setForm((f) => ({ ...f, message: 'Pick a rating from 1 to 5 first.' })); return; }
    setForm((f) => ({ ...f, sending: true, message: '' }));
    try {
      const res = await submitReview({ orderId: id, rating: form.rating, comment: form.comment });
      setReviewState({ loading: false, canReview: false, myReview: res?.review || null });
      setForm({ rating: 0, comment: '', sending: false, message: '' });
    } catch (err) {
      setForm((f) => ({ ...f, sending: false, message: err?.message || 'Could not save the review.' }));
    }
  };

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

  // What the money is doing, from the payment row on the order or from the payments list. A held
  // payment is the normal case after a checkout, and it used to have no line on this page at all.
  // These two lines are the buyer's payment and the seller's payout, and they are not the same
  // number: the payment carries the goods GST, which is not the seller's money. The payment used to
  // be labelled "Released to the seller" with the buyer's whole amount beside it, which read as if
  // the seller had received all of it while the payout panel said otherwise.
  const PAYMENT_LABEL = {
    PENDING: 'Started, not paid yet',
    PAID: 'Paid by the buyer',
    HELD: 'Held in escrow by the platform',
    RELEASED: 'Paid by the buyer, released from escrow',
    FAILED: 'Payment failed',
    REFUNDED: 'Refunded to the buyer',
  };
  const ESCROW_LABEL = {
    ESCROW_PENDING: 'Not funded yet',
    ESCROW_SECURED: 'Buyer\'s payment held in escrow',
    PAYOUT_PENDING: 'Payout due to the seller',
    PAYOUT_RELEASED: 'Payout released to the seller',
  };
  const paymentRow = payState.payment || order?.payment || null;
  const paymentStatus = String(paymentRow?.status || '').toUpperCase();
  const paidState = paymentRow && ['PAID', 'HELD', 'RELEASED', 'REFUNDED'].includes(paymentStatus)
    ? {
      label: PAYMENT_LABEL[paymentStatus] || paymentStatus,
      amount: paymentRow.amount == null ? null : Number(paymentRow.amount),
      escrow: ESCROW_LABEL[String(order?.escrowStatus || '')] || 'Not recorded',
      paidAt: paymentRow.paidAt || paymentRow.heldAt || paymentRow.updatedAt || null,
      releasedAt: paymentRow.releasedAt || null,
    }
    : null;

  // Cancellable while nothing has moved: not dispatched, not delivered, and no money captured.
  // The payment check was missing, so an order whose money was held still offered Cancel, which
  // the API then refused - a button that can only fail.
  const capturedStatuses = ['PAID', 'HELD', 'RELEASED', 'REFUNDED'];
  const moneyCaptured = capturedStatuses.includes(String(payState.payment?.status || '').toUpperCase())
    || ['ESCROW_SECURED', 'PAYOUT_PENDING', 'PAYOUT_RELEASED'].includes(String(order?.escrowStatus || ''));
  const canCancel = Boolean(order)
    && !['CANCELLED', 'COMPLETED', 'DELIVERED'].includes(order.status)
    && !order.trackingNumber
    && !['DISPATCHED', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED'].includes(String(order.fulfillmentStatus || ''))
    && !moneyCaptured;

  const handleInvoice = async () => {
    setInvoiceState({ busy: true, error: '' });
    try {
      await downloadInvoice(order.id, order.invoiceNumber);
      setInvoiceState({ busy: false, error: '' });
    } catch (err) {
      setInvoiceState({ busy: false, error: err?.message || 'The invoice could not be downloaded.' });
    }
  };

  const isBuyerParty = Boolean(user?.id && order?.buyerId && String(user.id) === String(order.buyerId));

  const saveGstin = async () => {
    // Checked here as well as on the server: "ABC123" was accepted and printed on an invoice.
    const candidate = (gstinState.value ?? order.buyerGstin ?? '').trim().toUpperCase();
    if (candidate && !isValidGstin(candidate)) {
      setGstinState((s2) => ({ ...s2, busy: false, message: null, error: 'That is not a valid GSTIN. It has 15 characters: state code, PAN, entity number, Z, and a check digit.' }));
      return;
    }
    setGstinState((s2) => ({ ...s2, busy: true, message: null, error: null }));
    try {
      const saved = await setOrderBuyerGstin(order.id, candidate);
      // Show what the server stored, not what was typed: the field and the invoice then agree.
      const stored = saved?.buyerGstin ?? candidate;
      setGstinState({ value: stored || '', busy: false, message: stored ? `Saved. The invoice will carry ${stored}.` : 'GSTIN cleared from this invoice.', error: null });
    } catch (err) {
      setGstinState((s2) => ({ ...s2, busy: false, error: err?.message || 'The GSTIN could not be saved.' }));
    }
  };

  const handleStartPayment = async () => {
    setPayState((s2) => ({ ...s2, busy: true, error: null, notice: null }));
    try {
      await createPaymentIntent(order.id);
      const rows = await listPayments().catch(() => []);
      const mine = (rows || []).find((p) => p.orderId === order.id) || null;
      setPayState((s2) => ({ ...s2, busy: false, payment: mine, notice: 'Payment started. Confirm it below to finish in test mode.' }));
    } catch (err) {
      setPayState((s2) => ({ ...s2, busy: false, error: err?.message || 'The payment could not be started.' }));
    }
  };

  const handleSimulate = async () => {
    setPayState((s2) => ({ ...s2, busy: true, error: null, notice: null }));
    try {
      await simulatePayment(payState.payment.id);
      const rows = await listPayments().catch(() => []);
      const mine = (rows || []).find((p) => p.orderId === order.id) || null;
      // The escrow line is read from the order, not from the payment: without re-reading the
      // order the page said "Escrow - Not funded yet" next to "Payment - Held by the platform"
      // until the buyer reloaded it.
      await loadOrder().catch(() => null);
      setPayState((s2) => ({ ...s2, busy: false, payment: mine, notice: 'Payment confirmed. The platform holds the money until delivery.' }));
    } catch (err) {
      setPayState((s2) => ({ ...s2, busy: false, error: err?.message || 'The confirmation could not be sent.' }));
    }
  };

  const handleCancel = async () => {
    // Two steps inside the page: a window.confirm is suppressed in embedded browsers, so the
    // button looked dead there.
    if (!cancelState.confirm) {
      setCancelState((s2) => ({ ...s2, confirm: true, error: '' }));
      return;
    }
    setCancelState({ busy: true, error: '', done: false, confirm: true });
    try {
      await cancelOrder(order.id);
      window.location.reload();
    } catch (err) {
      setCancelState({ busy: false, error: err?.message || 'The order could not be cancelled.', done: false });
    }
  };

  const events = Array.isArray(order.statusEvents) ? order.statusEvents : [];
  // The seller owns the dispatch record; the desk can correct it too. Only a cancelled order is
  // closed to it. A completed order still takes a correction (the API always did), and an order
  // taken to delivered with nothing recorded can still have the details added: the record is the
  // buyer's account of what arrived, and hiding the control left it empty for good.
  const canEditTracking = ['seller', 'admin'].includes(String(user?.role || '').toLowerCase())
    && String(order.status || '') !== 'CANCELLED';
  const dispatchDelivered = ['DELIVERED', 'COMPLETED'].includes(String(order.status || ''));
  const hasDispatch = Boolean(order.carrier || order.trackingNumber);
  const isSeller = Boolean(order.sellerId && user?.id && order.sellerId === user.id);
  const item = order.inventoryItem || {};
  const badge = STATUS_STYLE[order.status] || STATUS_STYLE.PROCESSING;

  // Same reason as the list: the desk's own order screen is /admin/orders. This sits after every
  // hook, so the redirect cannot change the number of hooks between renders.
  if (isAdmin) return <Navigate to="/admin/orders" replace />;

  return (
    <DashboardLayout title="Order">
      <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 700, textDecoration: 'none', marginBottom: 14 }}>
        <ArrowLeft size={16} /> All orders
      </Link>

      {/* The seller's side of the money, and the platform's cut, in one place. It was only visible
          by working it out from the invoice PDF. */}
      {order.commissionAmount !== null && order.commissionAmount !== undefined && (
        <div style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>{isSeller ? 'Your payout' : 'Money on this order'}</h3>
          <div style={{ display: 'grid', gap: 6, fontSize: 13.5 }}>
            <Row label="Taxable value of the goods" value={inr(order.subtotal ?? order.totalAmount)} />
            {order.goodsGstAmount != null && (
              <Row label={`GST on goods${order.goodsGstRatePercent != null ? ` (${order.goodsGstRatePercent}%)` : ''}`} value={`+ ${inr(order.goodsGstAmount)}`} />
            )}
            {/* The split a buyer needs to claim input credit. The desk showed it while the buyer's
                own order page did not, so the two screens disagreed about the same money. */}
            {order.goodsGstAmount != null && order.cgstAmount != null && (
              <Row label="  CGST + SGST" value={`${inr(order.cgstAmount)} + ${inr(order.sgstAmount)}`} />
            )}
            {order.goodsGstAmount != null && order.cgstAmount == null && order.igstAmount != null && (
              <Row label="  IGST" value={inr(order.igstAmount)} />
            )}
            {order.goodsGstAmount != null && order.cgstAmount == null && order.igstAmount == null && (
              <Row
                label="  GST split"
                value={`Not shown: ${(order.taxSplitBasis?.missing || ['buyer state / place of supply']).join(' and the ')} not on record for this order`}
              />
            )}
            {/* A split that was charged is never dropped: if its basis could not be checked, say
                that instead of letting the reader assume it was verified. */}
            {order.taxSplitBasis && order.taxSplitBasis.verified === false
              && (order.cgstAmount != null || order.igstAmount != null) && (
              <Row
                label="  GST split basis"
                value={`As charged on the order: the ${order.taxSplitBasis.missing.join(' and the ')} could not be established`}
              />
            )}
            {order.placeOfSupply && (
              <Row
                label="Place of supply"
                value={order.taxSplitDerived && order.taxSplitBasis
                  ? `${order.placeOfSupply} (split derived: ${order.taxSplitBasis.supplierState} against ${order.taxSplitBasis.placeOfSupply})`
                  : order.placeOfSupply}
              />
            )}
            <Row label="Order total" value={inr(order.totalAmount)} />
            {/* The seller's side of the money - commission, the GST on it and the payout - is the
                seller's business. The buyer's page printed all of it. */}
            {isSeller && (
              <>
                <Row label={`Platform commission${order.commissionPercent != null ? ` (${order.commissionPercent}%)` : ''}`} value={`- ${inr(order.commissionAmount)}`} />
                {order.gstAmount != null && (
                  <Row label={`GST on commission${order.gstRatePercent != null ? ` (${order.gstRatePercent}%)` : ''}`} value={`- ${inr(order.gstAmount)}`} />
                )}
                <div style={{ borderTop: '1px solid #e5e7eb', margin: '6px 0' }} />
                <Row label="You receive" value={inr(sellerPayout(order) ?? 0)} strong />
              </>
            )}
          </div>
          {isSeller && (
            <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#6b7280' }}>
              The payout is the taxable value of the goods less the commission and the GST on it. Goods GST is collected for the government and is not the seller's money.
            </p>
          )}
        </div>
      )}

      <div style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>
              Order {order.invoiceNumber || `#${order.id.slice(0, 8)}`}
            </div>
            <h2 style={{ margin: '4px 0 6px', fontSize: 20 }}>{item.title || item.productName || 'Listing'}</h2>
            <div style={{ fontSize: 13, color: '#6b7280' }}>
              {order.quantity} {item.unit ? (Number(order.quantity) === 1 ? String(item.unit).replace(/s$/, '') : item.unit) : (Number(order.quantity) === 1 ? 'unit' : 'units')} · {inr(order.totalAmount)} total
              {order.shippingAddress ? ` · ships to ${order.shippingAddress}` : ''}
            </div>
            <div style={{ fontSize: 13, color: '#374151', marginTop: 6 }}>
              Sold by <strong>{order.seller?.company?.companyName || order.seller?.name || 'the seller'}</strong>
            </div>
            {/* The seller ships to this buyer and had no way to see who they are on the page they
                open from the order list: the name and the company only, no email or phone. */}
            {isSeller && order.buyer && (
              <div style={{ fontSize: 13, color: '#374151', marginTop: 4 }}>
                Bought by <strong>{order.buyer.name || [order.buyer.firstName, order.buyer.lastName].filter(Boolean).join(' ') || 'the buyer'}</strong>
                {order.buyer.company?.companyName ? ` · ${order.buyer.company.companyName}` : ''}
              </div>
            )}
          </div>
          <span style={{ background: badge.bg, color: badge.color, borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700 }}>
            {STATUS_LABEL[order.status] || order.status}
          </span>
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleInvoice}
            disabled={invoiceState.busy}
            style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#0f172a', fontWeight: 700, cursor: invoiceState.busy ? 'default' : 'pointer' }}
          >
            {invoiceState.busy ? 'Preparing…' : 'Download invoice (PDF)'}
          </button>
          {invoiceState.error && (
            <span role="alert" style={{ fontSize: 13, color: '#b91c1c' }}>{invoiceState.error}</span>
          )}
        </div>

        {(hasDispatch || canEditTracking) && (
          <div style={{ marginTop: 12, fontSize: 13, color: '#374151', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Truck size={15} />
            {hasDispatch ? (
              <>
                {order.carrier || 'Carrier not given'}
                {order.trackingNumber ? ` · ${order.trackingNumber}` : ''}
              </>
            ) : (
              <span style={{ color: '#64748b' }}>No dispatch details recorded on this order.</span>
            )}
            {canEditTracking && (
              <button
                type="button"
                id="correct-tracking-btn"
                onClick={() => setTrackState({
                  open: !trackState.open,
                  carrier: order.carrier || '',
                  trackingNumber: order.trackingNumber || '',
                  busy: false,
                  error: '',
                  notice: '',
                })}
                style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 12.5 }}
              >
                {trackState.open ? 'Close' : hasDispatch ? 'Correct tracking' : 'Add dispatch details'}
              </button>
            )}
          </div>
        )}

        {canEditTracking && trackState.open && (
          <div style={{ marginTop: 10, padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: 10, background: '#f8fafc' }}>
            <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              {hasDispatch ? 'Correct the dispatch details' : 'Add the dispatch details'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <label style={{ fontSize: 12.5, color: '#374151' }}>
                Carrier
                <input
                  id="tracking-carrier"
                  value={trackState.carrier}
                  onChange={(e) => setTrackState((t) => ({ ...t, carrier: e.target.value, error: '' }))}
                  style={{ display: 'block', marginTop: 4, padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', minWidth: 170 }}
                />
              </label>
              <label style={{ fontSize: 12.5, color: '#374151' }}>
                Tracking number
                <input
                  id="tracking-number"
                  value={trackState.trackingNumber}
                  onChange={(e) => setTrackState((t) => ({ ...t, trackingNumber: e.target.value, error: '' }))}
                  style={{ display: 'block', marginTop: 4, padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', minWidth: 200 }}
                />
              </label>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#64748b' }}>
              {dispatchDelivered
                ? 'This order is already delivered, so its dispatch details can be corrected but not removed: enter both the carrier and the tracking number.'
                : 'Leave both empty to remove them.'}
            </p>
            {trackState.error && <p role="alert" style={{ margin: '6px 0 0', fontSize: 12.5, color: '#b91c1c' }}>{trackState.error}</p>}
            <button
              type="button"
              id="save-tracking-btn"
              disabled={trackState.busy}
              onClick={async () => {
                const carrier = trackState.carrier.trim();
                const trackingNumber = trackState.trackingNumber.trim();
                const before = {
                  carrier: String(order.carrier || '').trim(),
                  trackingNumber: String(order.trackingNumber || '').trim(),
                };
                // Saving the panel without touching anything used to append a "Tracking corrected to
                // X" row to the timeline, so the history claimed a correction that never happened.
                if (carrier === before.carrier && trackingNumber === before.trackingNumber) {
                  setTrackState((t) => ({ ...t, busy: false, open: false, error: '', notice: 'Nothing changed, so nothing was saved.' }));
                  return;
                }
                if (dispatchDelivered && (!carrier || !trackingNumber)) {
                  setTrackState((t) => ({ ...t, busy: false, error: 'A delivered order keeps its dispatch record: enter both the carrier and the tracking number.' }));
                  return;
                }
                setTrackState((t) => ({ ...t, busy: true, error: '', notice: '' }));
                try {
                  // No status in the body: this is a correction, not a move.
                  await updateOrderStatus(order.id, { trackingNumber, carrier });
                  await loadOrder().catch(() => null);
                  setTrackState((t) => ({ ...t, busy: false, open: false, notice: 'Dispatch details updated.' }));
                } catch (err) {
                  setTrackState((t) => ({ ...t, busy: false, error: err?.message || 'The tracking details could not be saved.' }));
                }
              }}
              style={{ marginTop: 10, padding: '8px 14px', borderRadius: 8, border: 'none', background: trackState.busy ? '#94a3b8' : '#047857', color: '#fff', fontWeight: 700, cursor: trackState.busy ? 'default' : 'pointer', fontSize: 13 }}
            >
              {trackState.busy ? 'Saving…' : 'Save dispatch details'}
            </button>
          </div>
        )}
        {/* Outside the panel: the panel closes on a successful save, and a message inside it went
            with it, so the seller was left with no word on whether the save landed. */}
        {trackState.notice && (
          <p role="status" style={{ margin: '8px 0 0', fontSize: 12.5, color: '#047857' }}>{trackState.notice}</p>
        )}
      </div>

      {/* The money on this order, whatever state it is in. This card used to render only while a
          payment was still owed, so a buyer whose money was held by the platform saw no payment
          line at all and was told further down the page that nothing had been captured. */}
      {order.status !== 'CANCELLED' && (
        <div style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>Payment and escrow</h3>
          {paidState && (
            <dl style={{ margin: '0 0 10px', display: 'grid', gridTemplateColumns: '150px 1fr', rowGap: 6, fontSize: 13.5 }}>
              <dt style={{ color: '#64748b' }}>Buyer paid</dt>
              <dd style={{ margin: 0, fontWeight: 600, color: '#0f172a' }}>
                {paidState.amount != null ? inr(paidState.amount) : 'Amount not recorded'}
                <span style={{ fontWeight: 400, color: '#475569' }}> · {paidState.label}</span>
              </dd>
              <dt style={{ color: '#64748b' }}>Escrow</dt>
              <dd style={{ margin: 0 }}>{paidState.escrow}</dd>
              {paidState.paidAt && (
                <>
                  <dt style={{ color: '#64748b' }}>Paid</dt>
                  <dd style={{ margin: 0 }}>{when(paidState.paidAt)}</dd>
                </>
              )}
              {paidState.releasedAt && (
                <>
                  <dt style={{ color: '#64748b' }}>Released from escrow</dt>
                  <dd style={{ margin: 0 }}>{when(paidState.releasedAt)}</dd>
                </>
              )}
              {/* The seller's own number, next to the buyer's payment so the two cannot be read as
                  one. It is the payout the panel above shows, less the goods GST. */}
              {paidState.releasedAt && sellerPayout(order) != null && (
                <>
                  <dt style={{ color: '#64748b' }}>Seller payout</dt>
                  <dd style={{ margin: 0, fontWeight: 600, color: '#0f172a' }}>{inr(sellerPayout(order))}</dd>
                </>
              )}
            </dl>
          )}
          {!paidState && payState.payment ? (
            <>
              <p style={{ margin: '0 0 10px', fontSize: 13.5, color: '#475569' }}>
                A payment is waiting to be confirmed{payState.mode === 'test' ? ' in test mode' : ''}.
              </p>
              {payState.mode === 'test' ? (
                <button
                  type="button"
                  onClick={handleSimulate}
                  disabled={payState.busy}
                  style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#047857', color: '#fff', fontWeight: 700, cursor: payState.busy ? 'default' : 'pointer' }}
                >
                  {payState.busy ? 'Confirming...' : 'Confirm demo payment'}
                </button>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>
                  Complete it in the gateway window that opened when the payment started.
                </p>
              )}
              <p style={{ margin: '8px 0 0', fontSize: 12, color: '#6b7280' }}>
                {payState.mode === 'test' ? 'Test mode: no real money moves and no card is charged.' : 'The platform holds the money until delivery is confirmed.'}
              </p>
            </>
          ) : paidState ? null : isBuyerParty ? (
            <>
              <button
                type="button"
                onClick={handleStartPayment}
                disabled={payState.busy}
                style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#047857', color: '#fff', fontWeight: 700, cursor: payState.busy ? 'default' : 'pointer' }}
              >
                {payState.busy ? 'Starting...' : payState.mode === 'test' ? 'Pay now (test mode)' : 'Pay now'}
              </button>
              <p style={{ margin: '8px 0 0', fontSize: 12, color: '#6b7280' }}>
                {payState.mode === 'test' ? 'Test mode: no real money moves and no card is charged.' : 'The platform holds the money until delivery is confirmed.'}
              </p>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: 13.5, color: '#475569' }}>
              No payment has been started on this order yet.
            </p>
          )}
          {payState.notice && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: '#047857' }}>{payState.notice}</p>}
          {payState.error && <p role="alert" style={{ margin: '8px 0 0', fontSize: 13, color: '#b91c1c' }}>{payState.error}</p>}
        </div>
      )}

      {isBuyerParty && order.status !== 'CANCELLED' && (
        <div style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>Your GSTIN on this invoice</h3>
          <p style={{ margin: '0 0 10px', fontSize: 13, color: '#475569' }}>
            Optional. It goes on the invoice so your accounts team can claim input credit. Leave it
            blank if you do not need it.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              value={gstinState.value ?? order.buyerGstin ?? ''}
              maxLength={15}
              placeholder="27AAPFU0939F1ZV"
              aria-label="Buyer GSTIN for this invoice"
              onChange={(e) => setGstinState((s2) => ({ ...s2, value: e.target.value.toUpperCase() }))}
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0', width: 200, fontFamily: 'monospace' }}
            />
            <button
              type="button"
              onClick={saveGstin}
              disabled={gstinState.busy}
              style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: gstinState.busy ? '#94a3b8' : '#047857', color: '#fff', fontWeight: 700, cursor: gstinState.busy ? 'default' : 'pointer' }}
            >
              {gstinState.busy ? 'Saving...' : 'Save GSTIN'}
            </button>
          </div>
          {gstinState.message && <p role="status" style={{ margin: '8px 0 0', fontSize: 13, color: '#047857' }}>{gstinState.message}</p>}
          {gstinState.error && <p role="alert" style={{ margin: '8px 0 0', fontSize: 13, color: '#b91c1c' }}>{gstinState.error}</p>}
        </div>
      )}

      {canCancel && (
        <div style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>Cancel this order</h3>
          <p style={{ margin: '0 0 10px', fontSize: 13.5, color: '#475569' }}>
            Nothing has been dispatched and no money has been captured, so this order can still be
            called off. The quantity goes back on the seller's listing. Once a payment is captured
            the way to undo the order is a refund from a dispute, not a cancellation.
          </p>
          {cancelState.error && (
            <p role="alert" style={{ margin: '0 0 10px', fontSize: 13.5, color: '#b91c1c' }}>{cancelState.error}</p>
          )}
          {cancelState.confirm && (
            <p role="alert" style={{ margin: '0 0 10px', fontSize: 13.5, color: '#b91c1c', fontWeight: 600 }}>
              This cannot be undone. Press Yes, cancel this order to go ahead.
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelState.busy}
              style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid #fecaca', background: cancelState.confirm ? '#b91c1c' : '#fef2f2', color: cancelState.confirm ? '#fff' : '#b91c1c', fontWeight: 700, cursor: cancelState.busy ? 'default' : 'pointer' }}
            >
              {cancelState.busy ? 'Cancelling…' : cancelState.confirm ? 'Yes, cancel this order' : 'Cancel order'}
            </button>
            {cancelState.confirm && (
              <button
                type="button"
                onClick={() => setCancelState({ busy: false, error: '', done: false, confirm: false })}
                style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', color: '#0f172a', fontWeight: 700, cursor: 'pointer' }}
              >
                Keep the order
              </button>
            )}
          </div>
        </div>
      )}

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
                    {/* The derived "Order placed" row carries the status as its note, which
                        printed the label twice under itself. */}
                    {event.note && event.note !== (STATUS_LABEL[event.status] || event.status) && (
                      <div style={{ fontSize: 13, color: '#374151', marginTop: 4 }}>{event.note}</div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div style={{ ...card, marginTop: 16 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Returns, refunds and disputes</h3>
        {disputes.length === 0 ? (
          <p style={{ margin: '0 0 10px', fontSize: 14, color: '#64748b' }}>
            No dispute has been raised on this order.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', margin: '0 0 12px', padding: 0, display: 'grid', gap: 10 }}>
            {disputes.map((d) => (
              <li key={d.id} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 10, fontSize: 13.5, color: '#334155' }}>
                <strong>{d.reason}</strong> · {d.status === 'RESOLVED' ? 'Resolved' : d.status === 'UNDER_REVIEW' ? 'Under review by an admin' : 'Open'}
                {d.status !== 'RESOLVED' && (
                  d.fundsHeld
                    ? <span style={{ color: '#92400e' }}> · funds are held until an admin resolves it</span>
                    : <span style={{ color: '#92400e' }}> · no payment was captured on this order, so there are no funds to hold</span>
                )}
                {d.resolution && <div style={{ color: '#475569', marginTop: 4 }}>Resolution: {d.resolution}</div>}
                {d.status !== 'RESOLVED' && (
                  <div style={{ marginTop: 8 }}>
                    {d.notes && d.notes.length > 0 && (
                      <ul style={{ listStyle: 'none', margin: '0 0 8px', padding: 0, display: 'grid', gap: 4 }}>
                        {d.notes.map((n) => (
                          <li key={n.id} style={{ fontSize: 12.5, color: '#475569' }}>
                            <strong>{n.authorName || 'A party'}:</strong> {n.body}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <textarea
                        value={disputeReplies[d.id] || ''}
                        onChange={(e) => setDisputeReplies((r) => ({ ...r, [d.id]: e.target.value }))}
                        rows={2}
                        placeholder="Add your side of this dispute"
                        style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit' }}
                      />
                      <button
                        type="button"
                        onClick={() => sendDisputeReply(d)}
                        disabled={replyBusy === d.id || !(disputeReplies[d.id] || '').trim()}
                        style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: replyBusy === d.id ? '#94a3b8' : '#047857', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}
                      >
                        {replyBusy === d.id ? 'Sending…' : 'Send reply'}
                      </button>
                    </div>
                    {replyMessage && <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>{replyMessage}</div>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {disputes.some((d) => d.status !== 'RESOLVED') ? null : disputeForm.open ? (
          <div>
            <input
              value={disputeForm.reason}
              onChange={(e) => setDisputeForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="What went wrong (one line)"
              style={{ width: '100%', padding: 9, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 14, marginBottom: 8 }}
            />
            <textarea
              value={disputeForm.description}
              onChange={(e) => setDisputeForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="The details an admin needs to judge it (optional)"
              rows={3}
              style={{ width: '100%', padding: 9, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 14, fontFamily: 'inherit' }}
            />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
              <button
                type="button"
                onClick={submitDispute}
                disabled={disputeForm.sending}
                style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#b91c1c', color: '#fff', fontWeight: 700, cursor: disputeForm.sending ? 'wait' : 'pointer' }}
              >
                {disputeForm.sending ? 'Raising…' : 'Raise dispute'}
              </button>
              <button type="button" onClick={() => setDisputeForm({ open: false, reason: '', description: '', sending: false, message: '' })} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 13.5 }}>
                Cancel
              </button>
              {disputeForm.message && <span style={{ fontSize: 13, color: '#b91c1c' }}>{disputeForm.message}</span>}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDisputeForm((f) => ({ ...f, open: true }))}
            style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontWeight: 700, cursor: 'pointer', fontSize: 13.5 }}
          >
            Raise a dispute
          </button>
        )}
      </div>

      <div style={{ ...card, marginTop: 16 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Your review</h3>
        {reviewState.myReview ? (
          <p style={{ margin: 0, fontSize: 14, color: '#334155' }}>
            You rated this order {reviewState.myReview.rating} out of 5.
            {reviewState.myReview.comment ? ` "${reviewState.myReview.comment}"` : ''}
          </p>
        ) : reviewState.canReview ? (
          <div>
            <p style={{ margin: '0 0 10px', fontSize: 13.5, color: '#64748b' }}>
              This order is complete, so you can rate it once. The other side sees your rating and comment.
            </p>
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, rating: n }))}
                  aria-label={`Rate ${n} out of 5`}
                  style={{
                    width: 36, height: 36, borderRadius: 8, cursor: 'pointer',
                    border: form.rating >= n ? '1px solid #059669' : '1px solid #e2e8f0',
                    background: form.rating >= n ? '#ecfdf5' : '#fff', fontWeight: 700, color: '#0f172a',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <textarea
              value={form.comment}
              onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="How did this order go? (optional)"
              rows={3}
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 14, fontFamily: 'inherit' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
              <button
                type="button"
                onClick={sendReview}
                disabled={form.sending}
                style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#047857', color: '#fff', fontWeight: 700, cursor: form.sending ? 'wait' : 'pointer' }}
              >
                {form.sending ? 'Saving…' : 'Submit review'}
              </button>
              {form.message && <span style={{ fontSize: 13, color: '#b91c1c' }}>{form.message}</span>}
            </div>
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 14, color: '#64748b' }}>
            {order.status === 'COMPLETED'
              ? 'You have already reviewed this order.'
              : 'A review opens once the order is completed.'}
          </p>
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
