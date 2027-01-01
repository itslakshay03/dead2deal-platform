import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, RefreshCw, Eye } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { downloadInvoice, cancelOrder } from '../../services/orderService';
import { refundPayment } from '../../services/paymentService';
import { sellerPayout } from '../../utils/money';
import { formatINR } from '../../utils/currency';
import adminService from '../../services/adminService';
import { TableSkeleton } from './AdminSkeleton';
import styles from './admin.module.css';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

/**
 * Orders and escrow, read from the platform database.
 *
 * The prototype version of this page listed invented transactions (made-up buyers, carriers,
 * tracking numbers and a hardcoded deal value) and a "release payout" button that only wrote
 * to localStorage. Payouts are not built - the payout engine refuses without the commission
 * and payout terms the client has not supplied - so this page reports what the database holds
 * and does not pretend to move money.
 */
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState(null);
  const [invoiceError, setInvoiceError] = useState(null);
  const [refundState, setRefundState] = useState({ busy: false, message: '', error: '', confirm: false, reason: '' });
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  // Status control for the desk. The detail modal was read-only while Refund was live, so an
  // operator could take money out of an order but not move the order itself.
  const [statusState, setStatusState] = useState({ next: '', busy: false, message: '', error: '', confirmCancel: false });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getOrders({
        status: statusFilter,
        page,
        limit: 15,
      });
      if (res && res.success) {
        setOrders(res.items || []);
        setTotalPages(res.totalPages || 1);
        setTotalOrders(res.total || 0);
      }
    } catch (err) {
      setError(err.message || 'Could not load orders from the server.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) => {
      const haystack = [
        order.id,
        order.buyer?.name,
        order.buyer?.email,
        order.seller?.name,
        order.seller?.email,
        order.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [orders, search]);

  const openDetail = async (orderId) => {
    setDetailError(null);
    setDetail({ id: orderId, loading: true });
    try {
      const res = await adminService.getOrder(orderId);
      setDetail(res?.order || null);
    } catch (err) {
      setDetail(null);
      setDetailError(err.message || 'Could not load that order.');
    }
  };

  const money = (value) => (value === null || value === undefined ? 'Not set' : `₹${formatINR(value)}`);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Orders &amp; Escrow</h1>
          <p className={styles.pageSubtitle}>
            Every order placed on Dead2Deal, newest first.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={fetchOrders} title="Reload orders">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Filter this page by order id, buyer or seller"
                className={styles.searchInput}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by order status"
            >
              <option value="">All statuses</option>
              <option value="PROCESSING">Processing</option>
              <option value="IN_TRANSIT">In transit</option>
              <option value="DELIVERED">Delivered</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            {totalOrders} order{totalOrders === 1 ? '' : 's'} on the platform
          </span>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>
            {error}
          </div>
        )}
        {detailError && (
          <div style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', fontSize: 13 }}>
            {detailError}
          </div>
        )}

        <div className={styles.tableWrapper}>
          <table className={`${styles.table} ${styles.ordersTable}`}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Total</th>
                <th>Status</th>
                <th>Placed</th>
                <th style={{ textAlign: 'right' }}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7}>
                    <TableSkeleton rows={6} columns={7} />
                  </td>
                </tr>
              ) : visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    {orders.length === 0
                      ? 'No orders have been placed on the platform yet.'
                      : 'No orders on this page match that filter.'}
                  </td>
                </tr>
              ) : (
                visibleOrders.map((order) => (
                  <tr key={order.id}>
                    {/* The invoice number a buyer can quote; the raw database id stays out of the
                        desk's first column. */}
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#0f172a' }}>
                      {order.invoiceNumber || 'Not numbered'}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{order.buyer?.name || 'Unnamed buyer'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{order.buyer?.email || ''}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{order.seller?.name || 'Unnamed seller'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{order.seller?.email || ''}</div>
                    </td>
                    <td style={{ fontWeight: 700, color: '#047857' }}>{money(order.totalAmount)}</td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgeNeutral}`}>{order.status || 'UNKNOWN'}</span>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {order.createdAt ? formatDate(order.createdAt) : 'N/A'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                        onClick={() => openDetail(order.id)}
                      >
                        <Eye size={12} /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className={`${styles.btn} ${styles.btnSecondary}`}>
              Previous
            </button>
            <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, color: '#64748b' }}>
              Page {page} of {totalPages}
            </span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className={`${styles.btn} ${styles.btnSecondary}`}>
              Next
            </button>
          </div>
        )}

        <div className={styles.tableFooter}>
          <span>Escrow and payouts are not automated yet. The one money action on this page is Refund the buyer, which sends the refund through the payment gateway.</span>
        </div>
      </div>

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 80,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
          }}
          onClick={() => setDetail(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 620, maxHeight: '80vh', overflow: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Order detail</h2>
            {detail.loading ? (
              <p style={{ color: '#64748b', fontSize: 13 }}>Loading...</p>
            ) : (
              // The desk needs the money and the goods, not just two names: subtotal, commission,
              // both taxes, escrow, payment state, payout due, the address and the item.
              <dl style={{ margin: '14px 0 0', display: 'grid', gridTemplateColumns: '170px 1fr', rowGap: 8, fontSize: 13 }}>
                <dt style={{ color: '#64748b' }}>Order</dt>
                <dd style={{ margin: 0, fontFamily: 'monospace' }}>
                  {detail.invoiceNumber || 'No invoice number'}
                  {detail.breakdownSource === 'reconstructed' && (
                    <span style={{ marginLeft: 8, fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 700, color: '#92400e', background: '#fef3c7', borderRadius: 999, padding: '2px 8px' }}>
                      Breakdown reconstructed
                    </span>
                  )}
                </dd>
                <dt style={{ color: '#64748b' }}>Status</dt><dd style={{ margin: 0 }}>{detail.status} · escrow {detail.escrowStatus || 'not set'}</dd>
                <dt style={{ color: '#64748b' }}>Buyer</dt>
                <dd style={{ margin: 0 }}>{detail.buyer?.name}{detail.buyer?.email ? ` (${detail.buyer.email})` : ''}</dd>
                <dt style={{ color: '#64748b' }}>Seller</dt>
                <dd style={{ margin: 0 }}>{detail.seller?.name}{detail.seller?.email ? ` (${detail.seller.email})` : ''}</dd>
                <dt style={{ color: '#64748b' }}>Item</dt>
                <dd style={{ margin: 0 }}>
                  {detail.inventoryItem?.title || detail.inventoryItem?.productName || 'Listing not recorded'}
                  {detail.quantity ? ` · ${detail.quantity} unit${detail.quantity === 1 ? '' : 's'}` : ''}
                </dd>
                <dt style={{ color: '#64748b' }}>Deliver to</dt><dd style={{ margin: 0 }}>{detail.shippingAddress || 'No address recorded'}</dd>
                <dt style={{ color: '#64748b' }}>Subtotal</dt><dd style={{ margin: 0 }}>{detail.subtotal != null ? money(detail.subtotal) : 'Not recorded'}</dd>
                <dt style={{ color: '#64748b' }}>Commission</dt>
                <dd style={{ margin: 0 }}>{detail.commissionAmount != null ? `${money(detail.commissionAmount)}${detail.commissionPercent != null ? ` (${detail.commissionPercent}%)` : ''}` : 'Not configured'}</dd>
                <dt style={{ color: '#64748b' }}>GST on commission</dt><dd style={{ margin: 0 }}>{detail.gstAmount != null ? money(detail.gstAmount) : 'Not recorded'}</dd>
                <dt style={{ color: '#64748b' }}>GST on goods</dt>
                <dd style={{ margin: 0 }}>
                  {detail.goodsGstAmount != null
                    ? `${money(detail.goodsGstAmount)}${detail.goodsGstRatePercent != null ? ` (${detail.goodsGstRatePercent}%)` : ''}${detail.cgstAmount != null ? ` · CGST ${money(detail.cgstAmount)} + SGST ${money(detail.sgstAmount)}` : detail.igstAmount != null ? ` · IGST ${money(detail.igstAmount)}` : ''}`
                    : 'Rate not configured'}
                </dd>
                <dt style={{ color: '#64748b' }}>HSN/SAC</dt>
                <dd style={{ margin: 0 }}>{detail.hsnCode || detail.inventoryItem?.hsnCode || 'Not recorded'}</dd>
                <dt style={{ color: '#64748b' }}>Freight</dt><dd style={{ margin: 0 }}>{detail.freightAmount != null ? money(detail.freightAmount) : 'Quoted separately, not included in this total'}</dd>
                <dt style={{ color: '#64748b' }}>Order total</dt><dd style={{ margin: 0 }}>{money(detail.totalAmount)}</dd>
                <dt style={{ color: '#64748b' }}>Payout due</dt>
                <dd style={{ margin: 0 }}>
                  {(() => {
                    const payout = sellerPayout(detail);
                    return payout !== null ? money(payout) : 'Cannot compute without a commission';
                  })()}
                </dd>
                {/* Where that payout goes. The desk pays the seller for a delivered order, so the
                    account it pays into sits next to the figure. Masked: enough to match a bank
                    statement, not the whole number. */}
                <dt style={{ color: '#64748b' }}>Pay the seller</dt>
                <dd style={{ margin: 0 }}>
                  {detail.sellerPayout?.onFile ? (
                    <>
                      <span style={{ fontWeight: 600 }}>{detail.sellerPayout.accountHolder || 'Name not recorded'}</span>
                      {detail.sellerPayout.accountNumber && (
                        <span style={{ display: 'block', fontFamily: 'monospace' }}>
                          {detail.sellerPayout.accountNumber}
                          {detail.sellerPayout.ifsc ? ` \u00b7 IFSC ${detail.sellerPayout.ifsc}` : ''}
                        </span>
                      )}
                      {detail.sellerPayout.upiId && (
                        <span style={{ display: 'block', fontFamily: 'monospace' }}>UPI {detail.sellerPayout.upiId}</span>
                      )}
                    </>
                  ) : (
                    <span style={{ color: '#92400e', background: '#fef3c7', borderRadius: 999, padding: '2px 8px', fontSize: 12, fontWeight: 600 }}>
                      No payout account on file
                    </span>
                  )}
                </dd>
                <dt style={{ color: '#64748b' }}>Payment</dt>
                <dd style={{ margin: 0 }}>
                  {detail.payment ? `${detail.payment.status} · ${money(detail.payment.amount)}` : 'No payment yet'}
                  {detail.payment?.status === 'REFUNDED' && (
                    <span style={{ display: 'block', fontSize: 12.5, color: '#64748b' }}>
                      Refunded{detail.payment.refundedAt ? ` on ${formatDateTime(detail.payment.refundedAt)}` : ''}
                      {detail.payment.refundReason ? ` — ${detail.payment.refundReason}` : ''}
                    </span>
                  )}
                </dd>
                <dt style={{ color: '#64748b' }}>Placed</dt>
                <dd style={{ margin: 0 }}>{detail.createdAt ? formatDateTime(detail.createdAt) : 'N/A'}</dd>
                <dt style={{ color: '#64748b' }}>Carrier</dt><dd style={{ margin: 0 }}>{detail.carrier || 'Not recorded'}</dd>
                <dt style={{ color: '#64748b' }}>Tracking</dt><dd style={{ margin: 0 }}>{detail.trackingNumber || 'Not recorded'}</dd>
              </dl>
            )}
            {detail.breakdownSource === 'reconstructed' && (
              <p style={{ margin: '12px 0 0', fontSize: 12, color: '#92400e', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 12px' }}>
                Breakdown reconstructed: this order was placed before commission and GST were configured. The figures are derived from its own total and the settings now in force, and the invoice carries the same numbers.
                {' '}The commission rate shown ({detail.commissionPercent != null ? `${detail.commissionPercent}%` : 'the current rate'}) is a platform placeholder, not a rate agreed with the client — the client sets their own rate in Settings.
              </p>
            )}
            {!detail.loading && (
              <div style={{ marginTop: 18, padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: 12, background: '#f8fafc' }}>
                <p style={{ margin: '0 0 8px', fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                  Move this order
                </p>
                <p style={{ margin: '0 0 10px', fontSize: 12, color: '#64748b' }}>
                  Every change is written to the audit log with your account as the actor.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    aria-label="New order status"
                    value={statusState.next}
                    onChange={(e) => setStatusState((st) => ({ ...st, next: e.target.value, message: '', error: '' }))}
                    style={{ padding: '7px 9px', fontSize: 13, borderRadius: 8, border: '1px solid #cbd5e1' }}
                  >
                    <option value="">Choose a status…</option>
                    {['PROCESSING', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED']
                      .filter((option) => option !== detail.status)
                      .map((option) => (
                        <option key={option} value={option}>{option.replace('_', ' ').toLowerCase()}</option>
                      ))}
                  </select>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}
                    disabled={!statusState.next || statusState.busy}
                    onClick={async () => {
                      setStatusState((st) => ({ ...st, busy: true, message: '', error: '' }));
                      try {
                        await adminService.updateOrderStatus(detail.id, { status: statusState.next });
                        setStatusState({ next: '', busy: false, message: `Order moved to ${statusState.next.replace('_', ' ').toLowerCase()}.`, error: '', confirmCancel: false });
                        await fetchOrders();
                        const refreshed = await adminService.getOrder(detail.id);
                        setDetail(refreshed?.order || detail);
                      } catch (err) {
                        setStatusState((st) => ({ ...st, busy: false, error: err?.message || 'The status could not be changed.' }));
                      }
                    }}
                  >
                    {statusState.busy ? 'Saving…' : 'Save status'}
                  </button>
                  {/* Cancelling is not just a status: the stock goes back on the listing and any
                      unpaid payment intent is closed. It uses the same path the buyer uses. */}
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                    disabled={statusState.busy || ['CANCELLED', 'DELIVERED', 'COMPLETED'].includes(detail.status)}
                    onClick={async () => {
                      if (!statusState.confirmCancel) {
                        setStatusState((st) => ({ ...st, confirmCancel: true, message: '', error: '' }));
                        return;
                      }
                      setStatusState((st) => ({ ...st, busy: true, confirmCancel: false, message: '', error: '' }));
                      try {
                        await cancelOrder(detail.id, 'Cancelled from the admin order desk');
                        setStatusState({ next: '', busy: false, message: 'Order cancelled; its stock is back on the listing.', error: '', confirmCancel: false });
                        await fetchOrders();
                        const refreshed = await adminService.getOrder(detail.id);
                        setDetail(refreshed?.order || detail);
                      } catch (err) {
                        setStatusState((st) => ({ ...st, busy: false, error: err?.message || 'The order could not be cancelled.' }));
                      }
                    }}
                  >
                    {statusState.confirmCancel ? 'Yes, cancel and return the stock' : 'Cancel this order'}
                  </button>
                </div>
                {statusState.message && <p role="status" style={{ margin: '8px 0 0', fontSize: 12.5, color: '#047857' }}>{statusState.message}</p>}
                {statusState.error && <p role="alert" style={{ margin: '8px 0 0', fontSize: 12.5, color: '#b91c1c' }}>{statusState.error}</p>}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              {detail.invoiceNumber && (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  disabled={invoiceBusy}
                  onClick={async () => {
                    // A failed download used to be swallowed, so the button looked dead. Say what
                    // went wrong instead.
                    setInvoiceError(null);
                    setInvoiceBusy(true);
                    try {
                      await downloadInvoice(detail.id, detail.invoiceNumber);
                    } catch (err) {
                      setInvoiceError(err?.message || 'The invoice could not be downloaded.');
                    } finally {
                      setInvoiceBusy(false);
                    }
                  }}
                >
                  {invoiceBusy ? 'Preparing invoice...' : 'Download invoice'}
                </button>
              )}
              {/* The desk could resolve a dispute as "refund the buyer" but had no way to send the
                  money back. This is the same refund path the payment API uses. */}
              {detail.payment && ['PAID', 'HELD'].includes(detail.payment.status) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexBasis: '100%' }}>
                  {refundState.confirm && (
                    <label style={{ fontSize: 12.5, color: '#475569' }}>
                      Why is this being refunded? It is written on the payment record.
                      <input
                        type="text"
                        value={refundState.reason}
                        onChange={(e) => setRefundState((s) => ({ ...s, reason: e.target.value }))}
                        placeholder="Reason for the refund"
                        aria-describedby="refund-reason-hint"
                        aria-invalid={!refundState.reason.trim()}
                        style={{
                          display: 'block', width: '100%', marginTop: 4, padding: '7px 9px', fontSize: 13,
                          borderRadius: 8, border: `1px solid ${refundState.reason.trim() ? '#cbd5e1' : '#f59e0b'}`,
                        }}
                      />
                      {/* A disabled button with no explanation reads as a broken page: the refund
                          is refused until a reason is written, and the screen says so. */}
                      <span
                        id="refund-reason-hint"
                        role="status"
                        style={{ display: 'block', marginTop: 4, fontSize: 12.5, color: refundState.reason.trim() ? '#64748b' : '#b45309' }}
                      >
                        {refundState.reason.trim()
                          ? 'This is written on the payment record and in the audit trail.'
                          : 'A reason is required before the refund can be sent. The button stays disabled until you write one.'}
                      </span>
                    </label>
                  )}
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnSecondary}`}
                    disabled={refundState.busy || (refundState.confirm && !refundState.reason.trim())}
                    onClick={async () => {
                      if (!refundState.confirm) {
                        setRefundState({
                          busy: false,
                          message: '',
                          error: '',
                          confirm: true,
                          reason: `Refund from the admin order desk for ${detail.invoiceNumber || detail.id}`,
                        });
                        return;
                      }
                      setRefundState((s) => ({ ...s, busy: true, message: '', error: '' }));
                      try {
                        const res = await refundPayment(detail.payment.id, refundState.reason.trim());
                        setRefundState({
                          busy: false,
                          message: `Refunded ${money(detail.payment.amount)} to the buyer`
                            + (res?.orderClosed
                              ? '; the order is cancelled and its stock is back on the listing.'
                              : '; the order keeps its status because it has already shipped.'),
                          error: '',
                          confirm: false,
                          reason: '',
                        });
                        await fetchOrders();
                      } catch (err) {
                        setRefundState((s) => ({ ...s, busy: false, message: '', error: err?.message || 'The refund could not be processed.' }));
                      }
                    }}
                  >
                    {refundState.busy ? 'Refunding…' : refundState.confirm ? 'Yes, refund the buyer' : 'Refund the buyer'}
                  </button>
                </div>
              )}
              <button
                type="button"
                className={`${styles.btn} ${styles.btnSecondary}`}
                onClick={() => { setDetail(null); setInvoiceError(null); setRefundState({ busy: false, message: '', error: '', confirm: false, reason: '' }); }}
              >
                Close
              </button>
            </div>
            {refundState.message && (
              <p role="status" style={{ margin: '10px 0 0', fontSize: 12.5, color: '#047857' }}>{refundState.message}</p>
            )}
            {refundState.error && (
              <p role="alert" style={{ margin: '10px 0 0', fontSize: 12.5, color: '#b91c1c' }}>{refundState.error}</p>
            )}
            {invoiceError && (
              <p role="alert" style={{ margin: '10px 0 0', fontSize: 12.5, color: '#b91c1c' }}>
                {invoiceError}
              </p>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
