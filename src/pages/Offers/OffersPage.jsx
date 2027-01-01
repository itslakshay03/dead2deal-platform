import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Clock, MessageSquare, ChevronDown } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import {
  OFFER_STATUS,
  formatTimestamp, getDaysRemaining, sortOffers,
} from '../../data/offers';
import { getOffers } from '../../services/offerService';
import { normalizeOffer, normalizeRFQ } from '../../utils/offerShape';
import { unitLabel } from '../../utils/units.js';
import { getRFQs } from '../../services/rfqService';
import { sendOffer } from '../../services/offerService';
import styles from './Offers.module.css';

/* ── helpers ────────────────────────────────────────────────── */
const fmtINR = n =>
  n == null ? '—' : n >= 100000
    ? `₹${(n / 100000).toFixed(2)}L`
    : `₹${Number(n).toLocaleString('en-IN')}`;

const STATUS_CLASS = {
  [OFFER_STATUS.SUBMITTED]:      styles.statusPending,
  [OFFER_STATUS.PENDING]:        styles.statusPending,
  [OFFER_STATUS.UNDER_REVIEW]:   styles.statusViewed,
  [OFFER_STATUS.VIEWED]:         styles.statusViewed,
  [OFFER_STATUS.SENT]:           styles.statusNegotiating,
  [OFFER_STATUS.OFFER_RECEIVED]: styles.statusCountered,
  [OFFER_STATUS.NEGOTIATING]:    styles.statusNegotiating,
  [OFFER_STATUS.COUNTERED]:      styles.statusCountered,
  [OFFER_STATUS.ACCEPTED]:       styles.statusAccepted,
  [OFFER_STATUS.REJECTED]:       styles.statusRejected,
  [OFFER_STATUS.EXPIRED]:        styles.statusExpired,
};

const SELLER_TABS = ['All', 'RFQs', 'Offers', 'New', 'Negotiating', 'Accepted', 'Rejected', 'Expired'];
const BUYER_TABS  = ['All', 'RFQs', 'Offers', 'Submitted', 'Under Review', 'Negotiating', 'Accepted', 'Rejected', 'Expired'];

function tabFilter(offers, tab, isSeller) {
  if (tab === 'All') return offers;
  if (tab === 'RFQs') return offers.filter(o => o.type === 'RFQ');
  if (tab === 'Offers') return offers.filter(o => o.type === 'Offer');
  if (tab === 'New' || tab === 'Pending' || tab === 'Submitted')
    return offers.filter(o => o.status === 'Submitted' || o.status === 'Pending');
  if (tab === 'Under Review' || tab === 'Viewed')
    return offers.filter(o => o.status === 'Under Review' || o.status === 'Viewed');
  if (tab === 'Negotiating' || tab === 'Sent' || tab === 'Offer Received' || tab === 'Countered')
    return offers.filter(o => ['Negotiating', 'Sent', 'Countered', 'Offer Received'].includes(o.status));
  if (tab === 'Accepted') return offers.filter(o => o.status === OFFER_STATUS.ACCEPTED);
  if (tab === 'Rejected') return offers.filter(o => o.status === OFFER_STATUS.REJECTED);
  if (tab === 'Expired') return offers.filter(o => o.status === OFFER_STATUS.EXPIRED);
  return offers;
}

/* ── OffersTable internal component ──────────────────────────── */
function OffersTable({ offers, isSeller, onChanged }) {
  const navigate = useNavigate();

  // A seller could accept or reject an RFQ but had no way to answer with a price, which is what
  // negotiating means. The API has always supported a quote; the screen never offered it. These
  // hooks sit above the empty-state return: below it, the hook order changed as soon as the first
  // RFQ arrived and the page threw.
  const [quoteFor, setQuoteFor] = useState(null);
  const [quoteForm, setQuoteForm] = useState({ amount: '', message: '' });
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteError, setQuoteError] = useState(null);
  const [quoteSent, setQuoteSent] = useState('');

  if (offers.length === 0) {
    return (
      <div className={styles.tableWrap}>
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>📋</span>
          <p className={styles.emptyTitle}>
            {isSeller ? 'No incoming RFQs' : 'No RFQs yet'}
          </p>
          <p className={styles.emptyText}>
            {isSeller
              ? 'Buyer quote requests will appear here once buyers submit RFQs for your inventory.'
              : 'Request a quote from any B2B inventory listing to get started.'}
          </p>
          {isSeller ? (
            <Link to="/marketplace" className={styles.emptyBtn} id="empty-view-marketplace">
              View Marketplace
            </Link>
          ) : (
            <Link to="/marketplace" className={styles.emptyBtn} id="empty-browse-inventory">
              Browse Inventory
            </Link>
          )}
        </div>
      </div>
    );
  }


  const openQuote = (offer) => {
    setQuoteFor(offer);
    setQuoteError(null);
    // A request that never settled left the button disabled, so the dialog stopped opening at
    // all and the row looked dead. Opening resets the busy flag.
    setQuoteBusy(false);
    setQuoteForm({ amount: offer.targetPrice ? String(offer.targetPrice) : '', message: '' });
  };

  const submitQuote = async () => {
    const amount = Number(String(quoteForm.amount).replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) { setQuoteError('Enter a price per unit.'); return; }
    const quantity = Math.max(1, Math.round(Number(quoteFor.quantity) || 1));
    setQuoteBusy(true);
    setQuoteError(null);
    try {
      const offer = await sendOffer({
        rfqId: quoteFor.id,
        amount,
        quantity,
        message: quoteForm.message || undefined,
      });
      // The panel used to close on any answer. If the API did not actually hand back an offer,
      // the seller was left believing one existed: say what happened instead.
      if (!offer || !offer.id) {
        setQuoteError('The platform accepted the request but did not return an offer. Reload the page and check the RFQ before sending it again.');
        return;
      }
      setQuoteFor(null);
      setQuoteSent(`Quote sent: ₹${Number(amount).toLocaleString('en-IN')} per ${unitLabel(quoteFor.unit, 2)} for ${quantity} ${unitLabel(quoteFor.unit, quantity)}. The buyer has been notified.`);
      // The list is reloaded by the page, not here: this table does not own the fetch.
      if (onChanged) await onChanged();
    } catch (err) {
      // The dialog can close on a slow request, so the failure is also written to the page
      // banner: a seller must never believe they quoted a buyer when nothing was created.
      const message = err?.message || 'The quote could not be sent.';
      setQuoteError(message);
      setQuoteSent('');
    } finally {
      setQuoteBusy(false);
    }
  };

  return (
    <div className={styles.tableWrap}>
      {quoteSent && (
        <div role="status" style={{ margin: '0 0 12px', padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: 13.5 }}>
          {quoteSent}
        </div>
      )}
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Type</th>
            {isSeller ? <th>Buyer</th> : <th>Seller</th>}
            <th>Product</th>
            <th>Quantity</th>
            <th>Message</th>
            <th>{isSeller ? 'Pricing & Offers' : 'Your Price / Target'}</th>
            <th>Submitted</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {offers.map(offer => {
            const price = offer.offerPrice ?? offer.targetPrice;
            const daysLeft = getDaysRemaining(offer.expiresAt);
            const sc = STATUS_CLASS[offer.status] || styles.statusPending;

            // Find seller responses and counter offers from history
            const sellerHistory = offer.history?.filter(h => h.actor === 'seller');
            const latestSellerOffer = sellerHistory?.length ? sellerHistory[sellerHistory.length - 1].price : null;
            const counterHistory = offer.history?.filter(h => h.action?.includes('Counter'));
            const latestCounter = counterHistory?.length ? counterHistory[counterHistory.length - 1].price : null;
            // No invented text: if the buyer wrote nothing, say so instead of putting words in their mouth.
            const msgSnippet = offer.message || offer.history?.[0]?.message || 'No message';

            return (
              <tr key={offer.id}>
                {/* Type */}
                <td>
                  <span className={`${styles.typeBadge} ${offer.type === 'RFQ' ? styles.typeRFQ : styles.typeOffer}`}>
                    {offer.type}
                  </span>
                </td>

                {/* Buyer / Seller */}
                <td>
                  <div className={styles.entityCell}>
                    <span className={styles.entityName}>
                      {isSeller
                        ? (offer.buyerCompany || 'Buyer')
                        : offer.sellerName}
                      {offer.buyerVerified && isSeller && (
                        <span className={styles.verifiedDot} title="Verified Business" />
                      )}
                    </span>
                    <span className={styles.entityLoc}>
                      {/* The buyer's row shows the seller, so it has to show the seller's
                          location - it used to print the buyer's city under the seller's name. */}
                      {isSeller
                        ? (offer.buyerLocation || 'Location not provided')
                        : (offer.sellerLocation || offer.seller?.location || 'Location not provided')}
                    </span>
                  </div>
                </td>

                {/* Product */}
                <td>
                  <div className={styles.productCell}>
                    <span className={styles.productName}>{offer.productTitle}</span>
                    <span className={styles.productSku}>{offer.productCondition}</span>
                  </div>
                </td>

                {/* Quantity */}
                <td>
                  <span className={styles.priceCell}>
                    {offer.quantity?.toLocaleString('en-IN')} {unitLabel(offer.unit, offer.quantity)}
                  </span>
                </td>

                {/* Buyer Message */}
                <td>
                  <div
                    style={{
                      maxWidth: 180,
                      fontSize: '0.75rem',
                      color: 'var(--color-gray-600)',
                      fontStyle: 'italic',
                      lineHeight: 1.3,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                    title={msgSnippet}
                  >
                    {offer.messageAuthor === 'seller' ? (
                      <span style={{ display: 'block', fontStyle: 'normal', fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-gray-400)' }}>
                        Seller's note
                      </span>
                    ) : null}
                    "{msgSnippet}"
                  </div>
                </td>

                {/* Price / Seller Offer / Counter Offer */}
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className={styles.priceCell}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--color-gray-400)', textTransform: 'uppercase', marginRight: 4 }}>
                        Req:
                      </span>
                      {price != null ? fmtINR(price) : '—'}
                    </span>
                    {latestSellerOffer && latestSellerOffer !== price && (
                      <span style={{ fontSize: '0.70rem', color: '#059669', fontWeight: 600 }}>
                        Offer: {fmtINR(latestSellerOffer)}
                      </span>
                    )}
                    {latestCounter && latestCounter !== latestSellerOffer && (
                      <span style={{ fontSize: '0.70rem', color: '#d97706', fontWeight: 600 }}>
                        Counter: {fmtINR(latestCounter)}
                      </span>
                    )}
                  </div>
                </td>

                {/* Submitted */}
                <td>
                  <div className={styles.dateCell}>
                    <span className={styles.dateMain}>{formatTimestamp(offer.submittedAt)}</span>
                    {daysLeft != null && daysLeft > 0 && offer.status === OFFER_STATUS.PENDING && (
                      <span className={styles.dateExpiry}>
                        <Clock size={10} /> {daysLeft}d left
                      </span>
                    )}
                  </div>
                </td>

                {/* Status */}
                <td>
                  <span className={`${styles.statusBadge} ${sc}`}>
                    {offer.status}
                  </span>
                </td>

                {/* Action */}
                <td>
                  <div className={styles.actionBtns}>
                    <Link
                      to={`/offers/${offer.id}`}
                      className={styles.viewBtn}
                      id={`view-offer-${offer.id}`}
                    >
                      View
                    </Link>
                    {isSeller && offer.type === 'RFQ' && ['Submitted', 'Under Review', 'Pending'].includes(offer.status) && (
                      <button
                        type="button"
                        className={styles.respondBtn}
                        id={`quote-rfq-${offer.id}`}
                        // The inline dialog here failed silently (no offer, no message, and then
                        // it stopped opening at all). The RFQ page's own quote form works, so the
                        // row sends the seller there instead of pretending to quote.
                        onClick={() => navigate(`/offers/${offer.id}`)}
                      >
                        Send quote
                      </button>
                    )}
                    {(offer.status === OFFER_STATUS.PENDING || offer.status === OFFER_STATUS.NEGOTIATING) && (
                      <Link
                        to={`/offers/${offer.id}`}
                        className={styles.respondBtn}
                        id={`respond-offer-${offer.id}`}
                      >
                        {isSeller ? 'Respond' : 'Review'} <ArrowRight size={11} />
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {quoteFor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Send a quote"
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={(e) => { if (e.target === e.currentTarget) setQuoteFor(null); }}
        >
          <div style={{ background: '#fff', borderRadius: 14, padding: 20, width: '100%', maxWidth: 460 }}>
            <h2 style={{ margin: '0 0 4px', fontSize: 17 }}>Send a quote</h2>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#475569' }}>
              {quoteFor.productTitle} - buyer asked for {quoteFor.quantity} {unitLabel(quoteFor.unit, quoteFor.quantity)}
              {quoteFor.targetPrice ? `, target ₹${quoteFor.targetPrice}` : ''}.
            </p>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 4 }} htmlFor="quote-amount">
              Your price per unit (₹)
            </label>
            <input
              id="quote-amount"
              type="text"
              inputMode="decimal"
              value={quoteForm.amount}
              // Prefilled with the buyer's target, so select it on focus: otherwise typing appends
              // and 800 + "950" becomes 800950.
              onFocus={(e) => e.target.select()}
              // Digits and one decimal point: a number input silently drops "1,200" and then
              // refuses a price the seller can see.
              onChange={(e) => setQuoteForm((f) => ({ ...f, amount: String(e.target.value).replace(/[^0-9.]/g, '') }))}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 12 }}
            />
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 4 }} htmlFor="quote-note">
              Note (optional)
            </label>
            <textarea
              id="quote-note"
              rows={3}
              value={quoteForm.message}
              onChange={(e) => setQuoteForm((f) => ({ ...f, message: e.target.value }))}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 12 }}
            />
            {quoteError && <p role="alert" style={{ margin: '0 0 10px', fontSize: 13, color: '#b91c1c' }}>{quoteError}</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setQuoteFor(null)} style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="button" onClick={submitQuote} disabled={quoteBusy} style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: quoteBusy ? '#94a3b8' : '#047857', color: '#fff', fontWeight: 700, cursor: quoteBusy ? 'default' : 'pointer' }}>
                {quoteBusy ? 'Sending...' : 'Send quote'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main OffersPage ─────────────────────────────────────────── */
export default function OffersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isSeller = user?.role === 'seller';

  const [allOffers, setAllOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [offerRes, rfqRes] = await Promise.all([
        getOffers({ limit: 100 }),
        // A swallowed failure looked exactly like "0 RFQs" next to a dashboard that had one.
        getRFQs({ limit: 100 }).catch((err) => { throw new Error(err?.message || 'Your RFQs could not be loaded.'); }),
      ]);
      const offers = (offerRes?.offers || []).map(normalizeOffer);
      const rfqs = (rfqRes?.rfqs || rfqRes?.rfq || []).map(normalizeRFQ);
      // An RFQ that already has offers is represented by those offers.
      const covered = new Set(offers.map(o => o.rfqId));
      setAllOffers([...offers, ...rfqs.filter(r => !covered.has(r.id))]);
    } catch (err) {
      setLoadError(err?.message || 'Your offers could not be loaded.');
      setAllOffers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const [activeTab, setActiveTab] = useState('All');
  const [search,    setSearch]    = useState('');
  const [sortBy,    setSortBy]    = useState('newest');

  const tabs = isSeller ? SELLER_TABS : BUYER_TABS;

  const filtered = useMemo(() => {
    let list = tabFilter(allOffers, activeTab, isSeller);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(o =>
        o.productTitle?.toLowerCase().includes(q) ||
        o.id?.toLowerCase().includes(q) ||
        o.buyerCompany?.toLowerCase().includes(q) ||
        o.buyerCompany?.toLowerCase().includes(q) ||
        o.sellerName?.toLowerCase().includes(q)
      );
    }
    return sortOffers(list, sortBy);
  }, [allOffers, activeTab, search, sortBy]);

  /* ── Summary card counts ── */
  // A request that has just arrived is SUBMITTED, not PENDING: counting only PENDING showed
  // "New RFQs 0" next to a list that had a new request in it.
  const NEW_STATUSES = [OFFER_STATUS.SUBMITTED, OFFER_STATUS.PENDING, OFFER_STATUS.UNDER_REVIEW].filter(Boolean);
  const newCount       = allOffers.filter(o => NEW_STATUSES.includes(o.status)).length;
  // One definition of an open negotiation, used by both summary cards and by the tabs: a row in
  // NEGOTIATING, a counter-offer in flight, or an offer sitting on a request the seller has
  // answered. Counting only the literal NEGOTIATING status showed 0 next to an open quote.
  const isNegotiating = (o) => o.status === OFFER_STATUS.NEGOTIATING
    || o.status === OFFER_STATUS.COUNTERED
    || (o.type === 'Offer' && String(o.rfqStatus || '').toUpperCase() === 'NEGOTIATING');
  const negotiateCount = allOffers.filter(isNegotiating).length;
  const acceptedCount  = allOffers.filter(o => o.status === OFFER_STATUS.ACCEPTED).length;
  // "Open requests value" is the asking value of everything still open: a request that has just
  // been sent is SUBMITTED and a fresh one is UNDER_REVIEW, and counting only PENDING/NEGOTIATING
  // printed Rs 0 next to two open requests worth Rs 1,800 and Rs 4,000.
  const OPEN_STATUSES = [
    OFFER_STATUS.SUBMITTED, OFFER_STATUS.UNDER_REVIEW,
    OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING,
  ].filter(Boolean);
  const potentialValue = allOffers
    .filter(o => OPEN_STATUSES.includes(o.status))
    .reduce((acc, o) => acc + ((o.offerPrice || o.targetPrice || 0) * (o.quantity || 0)), 0);

  // A request that has just been sent is SUBMITTED: counting only PENDING/NEGOTIATING showed
  // "Active Requests 0" next to a list that had one waiting.
  const buyerActive   = allOffers.filter(o => [OFFER_STATUS.SUBMITTED, OFFER_STATUS.UNDER_REVIEW, OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING].includes(o.status)).length;
  const buyerCounters = negotiateCount;

  /* ── Content ── */
  const Content = (
    <div className={styles.pageWrap}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            {isSeller ? 'Offers & RFQs' : 'My Offers & RFQs'}
          </h1>
          <p className={styles.pageSubtitle}>
            {isSeller
              ? 'Manage buyer requests and negotiate inventory deals.'
              : 'Track and manage your submitted RFQs and offers.'}
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className={styles.summaryRow}>
        {isSeller ? (
          <>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>New RFQs</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueBlue}`}>{newCount}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Pending Offers</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueAmber}`}>{allOffers.filter(o => o.type === 'Offer' && o.status === OFFER_STATUS.PENDING).length}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Negotiations</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueAmber}`}>{negotiateCount}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Accepted</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{acceptedCount}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Potential Value</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{fmtINR(potentialValue)}</p>
            </div>
          </>
        ) : (
          <>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Active Requests</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueBlue}`}>{buyerActive}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Pending Response</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueAmber}`}>{newCount}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Negotiations</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueAmber}`}>{buyerCounters}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Accepted Deals</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{acceptedCount}</p>
            </div>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel} title="Asking value of the requests still open, not including accepted deals">Open requests value</p>
              <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{fmtINR(potentialValue)}</p>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className={styles.tabRow}>
        {tabs.map(t => {
          const count = tabFilter(allOffers, t, isSeller).length;
          const isActive = activeTab === t;
          return (
            <button
              key={t}
              className={`${styles.tab} ${isActive ? styles.tabActive : ''}`}
              onClick={() => setActiveTab(t)}
              id={`offers-tab-${t.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {t}
              {t !== 'All' && (
                <span className={`${styles.tabCount} ${isActive ? styles.tabActiveCount : ''}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search + Sort */}
      <div className={styles.controlsRow}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            id="offers-search"
            type="text"
            className={styles.searchInput}
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={isSeller
              ? 'Search by buyer, product, RFQ ID or offer ID…'
              : 'Search by product, seller or reference ID…'}
          />
        </div>
        <div className={styles.sortWrap}>
          <ChevronDown size={14} className={styles.sortIcon} />
          <select
            id="offers-sort"
            className={styles.sortSelect}
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            aria-label="Sort offers"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="value">Highest Value</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading && (
        <div style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--color-gray-500)', fontSize: 14 }}>
          Loading your offers…
        </div>
      )}

      {!loading && loadError && (
        <div role="alert" style={{
          background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
          borderRadius: 10, padding: '12px 16px', margin: '16px 24px', fontSize: 14,
          display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap',
        }}>
          <span><strong>Your offers could not be loaded.</strong> {loadError}</span>
          <button
            type="button"
            onClick={load}
            style={{ border: '1px solid #991b1b', background: '#fff', color: '#991b1b', borderRadius: 8, padding: '6px 12px', fontWeight: 600, cursor: 'pointer' }}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !loadError && <OffersTable offers={filtered} isSeller={isSeller} onChanged={load} />}
    </div>
  );

  /* ── Render inside DashboardLayout for sellers, standalone for buyers ── */
  if (isSeller) {
    return <DashboardLayout>{Content}</DashboardLayout>;
  }

  return (
    <div className={styles.buyerPage}>
      <PublicNavbar variant="marketplace" />
      <div className={styles.buyerPageContent}>{Content}</div>
    </div>
  );
}
