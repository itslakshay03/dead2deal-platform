import React, { useState, useCallback, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, XCircle, RefreshCw, ShieldCheck,
  MapPin, Package, Clock, Calendar, MessageSquare, Send, DollarSign,
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import {
  OFFER_STATUS,
  formatTimeShort, formatDateShort, getDaysRemaining,
} from '../../data/offers';
import {
  getOfferById, acceptOffer, rejectOffer, counterOffer, sendOffer,
} from '../../services/offerService';
import { getRFQById, acceptRFQ, rejectRFQ } from '../../services/rfqService';
import { getOffers } from '../../services/offerService';
import { normalizeOffer, normalizeRFQ } from '../../utils/offerShape';
import { unitLabel } from '../../utils/units.js';
import { checkContactGuard } from '../../utils/contactGuard';
import styles from './OfferDetail.module.css';

/* ── helpers ── */
const fmtINR = n =>
  n == null ? '—' : n >= 100000
    ? `₹${(n / 100000).toFixed(2)}L`
    : `₹${Number(n).toLocaleString('en-IN')}`;

const fmtPrice = n =>
  n == null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`;

const STATUS_CLASS = {
  [OFFER_STATUS.PENDING]:     styles.statusPending,
  [OFFER_STATUS.VIEWED]:      styles.statusViewed,
  [OFFER_STATUS.NEGOTIATING]: styles.statusNegotiating,
  [OFFER_STATUS.COUNTERED]:   styles.statusCountered,
  [OFFER_STATUS.ACCEPTED]:    styles.statusAccepted,
  [OFFER_STATUS.REJECTED]:    styles.statusRejected,
  [OFFER_STATUS.EXPIRED]:     styles.statusExpired,
};

function dotClass(actor, action) {
  if (action?.includes('Accepted')) return styles.dotAccepted;
  if (action?.includes('Rejected') || action?.includes('Expired')) return styles.dotRejected;
  if (actor === 'buyer')  return styles.dotBuyer;
  if (actor === 'seller') return styles.dotSeller;
  return styles.dotSystem;
}

function dotLabel(actor, action) {
  if (actor === 'buyer')  return 'B';
  if (actor === 'seller') return 'S';
  return '⚙';
}

/* ── Accepted terminal state ── */
function AcceptedState({ offer, onGoBack }) {
  const agreedPrice = offer.agreedPrice || offer.offerPrice || offer.targetPrice;
  const total = agreedPrice && offer.quantity ? agreedPrice * offer.quantity : null;

  return (
    <div className={styles.terminalCard}>
      <div className={styles.terminalIcon}>🤝</div>
      <h2 className={styles.terminalTitle}>Deal Accepted</h2>
      <p className={styles.terminalSubtitle}>
        Both parties have agreed. The transaction is ready to proceed.
      </p>

      <div className={styles.dealSummary}>
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Product</span>
          <span className={styles.dealValue}>{offer.productTitle}</span>
        </div>
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Quantity</span>
          <span className={styles.dealValue}>{offer.quantity?.toLocaleString('en-IN')} {unitLabel(offer.unit, offer.quantity)}</span>
        </div>
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Agreed Price</span>
          <span className={`${styles.dealValue} ${styles.dealValueGreen}`}>{fmtPrice(agreedPrice)} / {unitLabel(offer.unit, 2)}</span>
        </div>
        {total && (
          <div className={styles.dealRow}>
            <span className={styles.dealLabel}>Total Deal Value</span>
            <span className={`${styles.dealValue} ${styles.dealValueGreen}`}>{fmtINR(total)}</span>
          </div>
        )}
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Buyer</span>
          <span className={styles.dealValue}>{offer.buyerCompany || '—'}</span>
        </div>
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Seller</span>
          <span className={styles.dealValue}>{offer.sellerName}</span>
        </div>
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Status</span>
          <span className={`${styles.dealValue} ${styles.dealValueGreen}`}>✓ Accepted</span>
        </div>
      </div>

      {/* Transaction Ready notice */}
      <div className={styles.paymentNotice}>
        <span className={styles.paymentNoticeIcon}>🔐</span>
        <div>
          <p className={styles.paymentNoticeTitle}>Transaction Ready</p>
          <p className={styles.paymentNoticeText}>
            The order is created and payable now: pay from the order page and the money is held in escrow until you confirm delivery.
            Please coordinate delivery details with the counterparty directly.
          </p>
        </div>
      </div>

      <div className={styles.terminalActions}>
        <Link to="/offers" className={styles.btnPrimary}>
          ← Back to Offers
        </Link>
        <Link to="/marketplace" className={styles.btnSecondary}>
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}

/* ── Rejected terminal state ── */
function RejectedState({ offer }) {
  return (
    <div className={styles.terminalCard}>
      <div className={styles.terminalIcon}>❌</div>
      <h2 className={styles.terminalTitle}>Offer Rejected</h2>
      <p className={styles.terminalSubtitle}>
        This request was not accepted. You can browse more listings or try a different offer.
      </p>
      <div className={styles.terminalActions}>
        <Link to="/offers" className={styles.btnSecondary}>← Back to Offers</Link>
        <Link to="/marketplace" className={styles.btnPrimary}>Browse Marketplace</Link>
      </div>
    </div>
  );
}

/* ── Expired terminal state ── */
function ExpiredState({ offer }) {
  return (
    <div className={styles.terminalCard}>
      <div className={styles.terminalIcon}>⏰</div>
      <h2 className={styles.terminalTitle}>Offer Expired</h2>
      <p className={styles.terminalSubtitle}>
        The validity period for this {offer.type} has passed.
      </p>
      <div className={styles.terminalActions}>
        <Link to="/offers" className={styles.btnSecondary}>← Back to Offers</Link>
        <Link to={`/marketplace/${offer.productId}`} className={styles.btnPrimary}>
          View Product Again
        </Link>
      </div>
    </div>
  );
}

/* ── Main OfferDetailPage ── */
export default function OfferDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSeller = user?.role === 'seller';

  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const [showCounter,    setShowCounter]    = useState(false);
  const [confirmAction,  setConfirmAction]  = useState(null); // 'accept' | 'reject'
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [counterForm,    setCounterForm]    = useState({ price: '', quantity: '', message: '' });
  const [counterErrors,  setCounterErrors]  = useState({});

  // Seller Send Offer panel (shown when seller views a Pending RFQ)
  const [showSendOffer,  setShowSendOffer]  = useState(false);
  const [sendOfferForm,  setSendOfferForm]  = useState({
    offerPrice: '', quantity: '', deliveryTimeline: '', validFor: '7', message: '',
  });
  const [sendOfferErrors, setSendOfferErrors] = useState({});
  const [offerSent, setOfferSent] = useState(false);
  // Declared with the other hooks: it used to sit below the loading and not-found returns, which
  // changed the hook order between renders and crashed the page.
  const [acceptError, setAcceptError] = useState('');
  // An RFQ is the buyer's request; the seller answers it with an offer that lives on its own
  // record. This page used to tell the buyer to respond to that answer and then give them no way
  // to see it or act on it, so the terms and a way through are shown here.
  const [sellerQuote, setSellerQuote] = useState(null);

  // Everything on this screen comes from the API. An id can be an offer or a bare RFQ
  // that has no offer on it yet, so a 404 from one is answered by asking for the other.
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      let row = null;
      try {
        row = normalizeOffer(await getOfferById(id));
      } catch (err) {
        if (err?.status === 404) row = normalizeRFQ(await getRFQById(id));
        else throw err;
      }
      setOffer(row);
      setCounterForm((prev) => ({ ...prev, quantity: prev.quantity || row?.quantity || '' }));
      setSendOfferForm((prev) => ({ ...prev, quantity: prev.quantity || row?.quantity || '' }));
    } catch (err) {
      setOffer(null);
      setLoadError(err?.message || 'This request could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!offer || offer.type !== 'RFQ') { setSellerQuote(null); return; }
    let cancelled = false;
    getOffers({ rfqId: offer.id, limit: 20 })
      .then((res) => {
        if (cancelled) return;
        const rows = (res?.offers || []).map(normalizeOffer).filter(Boolean);
        // The seller's answer, not the buyer's own message on the same thread.
        const fromSeller = rows
          .filter((row) => row.senderId && row.senderId !== offer.buyerId)
          .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
        setSellerQuote(fromSeller[0] || null);
      })
      .catch(() => { if (!cancelled) setSellerQuote(null); });
    return () => { cancelled = true; };
  }, [offer]);

  const runAction = async (fn, { onSuccess } = {}) => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await fn();
      await load();
      if (onSuccess) onSuccess();
    } catch (err) {
      // The server's reason is what the user sees - it knows about stock, status and rights.
      setActionError(err?.message || 'That did not go through.');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !offer) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: '#6b7280' }}>
        Loading this request…
      </div>
    );
  }

  if (!offer) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center' }}>
        <h2>{loadError || 'Request not found'}</h2>
        <p style={{ color: '#6b7280', fontSize: 14 }}>
          {loadError
            ? 'It may have been withdrawn, or it belongs to another account.'
            : 'This request does not exist any more.'}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 8 }}>
          {loadError && (
            <button
              type="button"
              onClick={load}
              style={{ border: '1px solid #059669', background: '#047857', color: '#fff', borderRadius: 8, padding: '8px 14px', fontWeight: 600, cursor: 'pointer' }}
            >
              Try again
            </button>
          )}
          <Link to="/offers" style={{ color: '#059669', alignSelf: 'center' }}>← Back to Offers</Link>
        </div>
      </div>
    );
  }

  const buyer = offer.buyer;
  const daysLeft = getDaysRemaining(offer.expiresAt);
  const effectivePrice = offer.offerPrice ?? offer.targetPrice;
  const totalValue = effectivePrice && offer.quantity ? effectivePrice * offer.quantity : null;
  const canAct = [OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING, OFFER_STATUS.SUBMITTED, OFFER_STATUS.UNDER_REVIEW].includes(offer.status);
  const isRFQ = offer.type === 'RFQ';
  // Who wrote this? offerSent only lived in this session: after a reload the author saw the
  // Accept button on their own offer again. The row carries the sender, so read that instead.
  const isOfferAuthor = Boolean(!isRFQ && offer.senderId && user?.id && offer.senderId === user.id);
  const isRfqAuthor = Boolean(isRFQ && offer.buyerId && user?.id && offer.buyerId === user.id);
  const canRespond = !isOfferAuthor && !isRfqAuthor;

  /* ── Actions ── */
  // The listing's category, not the item's condition: the two were being printed in each other's
  // place on this page.
  const offerCategory = offer?.productCategory || offer?.rfq?.inventoryItem?.category || null;

  const handleAccept = () => {
    // The order needs somewhere to be delivered: accepting without an address used to create an
    // order with an empty one, which nobody can fulfil.
    // Open the address field instead of returning silently: a 422 the page swallows looks like a
    // button that does nothing.
    if (deliveryAddress.trim().length < 10) { setConfirmAction('accept'); return; }
    // An RFQ is accepted by the seller, at the price and quantity the buyer asked for. Accepting
    // it creates the order on the server, so the deal no longer stops at "Submitted".
    if (isRFQ) {
      if (!isSeller) return;
      runAction(() => acceptRFQ(offer.id, deliveryAddress.trim()), { onSuccess: () => setConfirmAction(null) });
      return;
    }
    runAction(() => acceptOffer(offer.id, deliveryAddress.trim()), { onSuccess: () => setConfirmAction(null) });
  };

  const handleReject = () => {
    if (isRFQ) {
      runAction(() => rejectRFQ(offer.id), { onSuccess: () => setConfirmAction(null) });
      return;
    }
    runAction(() => rejectOffer(offer.id), { onSuccess: () => setConfirmAction(null) });
  };

  /**
 * A money field a person types into.
 *
 * These were `type="number"` controlled inputs: a browser silently discards a keystroke it does
 * not consider numeric ("1,200", "₹1200", "1200.50" typed with a stray comma), the input reports
 * an empty value, and the form then refused a price the seller could see on screen. A text field
 * that keeps digits and one decimal point keeps what was typed, so what is validated is what is
 * shown.
 */
const sanitiseAmount = (raw) => {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

const amountOf = (raw) => {
  const n = Number(String(raw ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const validateCounter = () => {
    const e = {};
    if (amountOf(counterForm.price) <= 0) e.price = 'Enter a valid counter price.';
    if (!counterForm.quantity || Number(counterForm.quantity) <= 0) e.quantity = 'Enter a valid quantity.';
    // Anti-circumvention: block contact info in counter-offer messages
    if (counterForm.message) {
      const guard = checkContactGuard(counterForm.message);
      if (guard.blocked) e.message = guard.reason;
    }
    return e;
  };

  const handleCounter = () => {
    const errs = validateCounter();
    if (Object.keys(errs).length) { setCounterErrors(errs); return; }
    runAction(
      () => counterOffer(offer.id, {
        price: amountOf(counterForm.price),
        quantity: Number(counterForm.quantity),
        message: counterForm.message || undefined,
      }),
      {
        onSuccess: () => {
          setShowCounter(false);
          setCounterForm({ price: '', quantity: offer.quantity || '', message: '' });
          setCounterErrors({});
        },
      }
    );
  };

  /* ── Seller: Send Offer in response to RFQ ── */
  const validateSendOffer = () => {
    const e = {};
    if (amountOf(sendOfferForm.offerPrice) <= 0)
      e.offerPrice = 'Enter a valid offer price.';
    if (!sendOfferForm.quantity || Number(sendOfferForm.quantity) <= 0)
      e.quantity = 'Enter a valid quantity.';
    // These two are marked required on the form and were never checked, so a quote went out with
    // the delivery terms silently missing.
    if (!String(sendOfferForm.deliveryTimeline || '').trim())
      e.deliveryTimeline = 'Say when you can deliver, so the buyer can compare quotes.';
    const validity = Number(sendOfferForm.validFor);
    if (!Number.isFinite(validity) || validity < 1 || validity > 30)
      e.validFor = 'Offer validity is between 1 and 30 days.';
    // Anti-circumvention: block contact info in seller offer messages
    if (sendOfferForm.message) {
      const guard = checkContactGuard(sendOfferForm.message);
      if (guard.blocked) e.message = guard.reason;
    }
    return e;
  };

  const handleSendOffer = () => {
    const errs = validateSendOffer();
    if (Object.keys(errs).length) { setSendOfferErrors(errs); return; }
    runAction(
      () => sendOffer({
        rfqId: offer.id,
        amount: amountOf(sendOfferForm.offerPrice),
        quantity: Number(sendOfferForm.quantity),
        // The API stores one message, so the delivery terms go in it rather than being collected
        // and thrown away.
        message: [
          sendOfferForm.message && sendOfferForm.message.trim(),
          `Delivery: ${sendOfferForm.deliveryTimeline.trim()}. Offer valid ${Number(sendOfferForm.validFor)} day${Number(sendOfferForm.validFor) === 1 ? '' : 's'}.`,
        ].filter(Boolean).join(' '),
      }),
      {
        onSuccess: () => {
          setShowSendOffer(false);
          setOfferSent(true);
        },
      }
    );
  };

  /* ── Layout ── */
  const sc = STATUS_CLASS[offer.status] || styles.statusPending;

  const Content = (
    <div className={styles.detailWrap}>
      {/* Back */}
      <Link to="/offers" className={styles.backLink}>
        <ArrowLeft size={15} /> Back to Offers & RFQs
      </Link>

      {/* Header */}
      <div className={styles.detailHeader}>
        <div className={styles.detailTitleRow}>
          {/* The database id used to sit here in capitals; it is not a reference anyone quotes. */}
          <h1 className={styles.detailTitle}>
            <span className={`${styles.typeBadge} ${offer.type === 'RFQ' ? styles.typeRFQ : styles.typeOffer}`} style={{ fontSize: '0.75rem', marginRight: 8 }}>
              {offer.type}
            </span>
            {offer.productTitle}
          </h1>
          <div className={styles.detailMeta}>
            <span className={`${styles.statusBadgeLg} ${sc}`}>
              {offer.status}
            </span>
            {daysLeft != null && daysLeft > 0 && canAct && (
              <span className={styles.expiryBanner}>
                <Clock size={14} /> Expires in {daysLeft} day{daysLeft !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Terminal states ── */}
      {offer.status === OFFER_STATUS.ACCEPTED && (
        <AcceptedState offer={offer} />
      )}
      {offer.status === OFFER_STATUS.REJECTED && (
        <RejectedState offer={offer} />
      )}
      {offer.status === OFFER_STATUS.EXPIRED && (
        <ExpiredState offer={offer} />
      )}

      {/* ── Active / Negotiating content ── */}
      {canAct && (
        <>
          <div className={styles.detailGrid}>
            {/* ── Product Card ── */}
            <div className={styles.card}>
              <p className={styles.cardTitle}>Product</p>
              <div className={styles.productRow}>
                {offer.productImage ? (
                  <img
                    src={offer.productImage}
                    alt={offer.productTitle}
                    className={styles.productThumb}
                    width={80}
                    height={80}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className={styles.productThumb} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', color: '#9ca3af' }}>
                    <Package size={22} />
                  </div>
                )}
                <div className={styles.productInfo}>
                  <p className={styles.productName}>{offer.productTitle}</p>
                  <span className={styles.productCond}>
                    <ShieldCheck size={11} /> {offer.productCondition || 'Condition not given'}
                  </span>
                  <div className={styles.productMeta}>
                    <span className={styles.productMetaRow}>
                      <Package size={12} />
                      Available: <strong>{offer.availableQty?.toLocaleString('en-IN')} {unitLabel(offer.unit, offer.availableQty)}</strong>
                    </span>
                    <span className={styles.productMetaRow}>
                      Listed at: <strong>{fmtPrice(offer.listedPrice)} / {unitLabel(offer.unit, 2)}</strong>
                    </span>
                    <span className={styles.productMetaRow}>
                      Seller: <strong>{offer.sellerName}</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Request Summary ── */}
            <div className={styles.card}>
              <p className={styles.cardTitle}>Request Summary</p>
              <div className={styles.dataGrid}>
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>Type</span>
                  <span className={styles.dataValue}>{offer.type}</span>
                </div>
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>Quantity</span>
                  <span className={styles.dataValue}>{offer.quantity?.toLocaleString('en-IN')} {unitLabel(offer.unit, offer.quantity)}</span>
                </div>
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>
                    {offer.type === 'RFQ' ? 'Target Price' : 'Offered Price'}
                  </span>
                  <span className={`${styles.dataValueLg} ${styles.dataValueGreen}`}>
                    {fmtPrice(effectivePrice)}
                    {effectivePrice != null && <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--color-gray-400)' }}> / {unitLabel(offer.unit, 2)}</span>}
                  </span>
                </div>
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>Listed Price</span>
                  <span className={styles.dataValue}>{fmtPrice(offer.listedPrice)} / {unitLabel(offer.unit, 2)}</span>
                </div>
                {totalValue && (
                  <div className={styles.dataRow} style={{ gridColumn: '1 / -1' }}>
                    <span className={styles.dataLabel}>Request Total</span>
                    <span className={`${styles.dataValueLg} ${styles.dataValueGreen}`}>
                      {fmtINR(totalValue)}
                    </span>
                  </div>
                )}
              </div>
              {offer.message && (
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>
                    {offer.messageAuthor === 'seller' ? "Seller's note" : 'Buyer message'}
                  </span>
                  <span className={styles.dataValue} style={{ fontWeight: 'normal', color: 'var(--color-gray-600)', fontStyle: 'italic' }}>
                    "{offer.message}"
                  </span>
                </div>
              )}
              {offer.deliveryLocation && (
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>Delivery Location</span>
                  <span className={styles.dataValue}>
                    <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                    {offer.deliveryLocation}
                  </span>
                </div>
              )}
              {offer.requiredBy && (
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>Required By</span>
                  <span className={styles.dataValue}>
                    <Calendar size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                    {formatDateShort(offer.requiredBy)}
                  </span>
                </div>
              )}
            </div>

            {/* ── Buyer Profile (shown to seller) / Seller Profile (shown to buyer) ── */}
            {isSeller && buyer ? (
              <div className={styles.card}>
                <p className={styles.cardTitle}>Buyer Profile</p>
                <div className={styles.profileRow}>
                  <div className={styles.profileAvatar} style={{ background: buyer.avatarColor }}>
                    {buyer.initials}
                  </div>
                  <div>
                    <p className={styles.profileName}>
                      {buyer.company}
                      {buyer.verified && (
                        <span className={styles.profileVerified}>
                          <ShieldCheck size={10} /> Verified
                        </span>
                      )}
                    </p>
                    <div className={styles.profileMeta}>
                      {buyer.location && (
                        <span className={styles.profileMetaItem}><MapPin size={12} /> {buyer.location}</span>
                      )}
                      {buyer.memberSince && (
                        <span className={styles.profileMetaItem}><Calendar size={12} /> Member since {buyer.memberSince}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.card}>
                <p className={styles.cardTitle}>Seller Profile</p>
                {/* Real seller data only. This card used to print a fixed "KI" avatar, "Noida, UP",
                    "Industrial Machinery" and "Seller since Mar 2023" for every seller, with a
                    Verified tick that nobody had checked. */}
                <div className={styles.profileRow}>
                  <div className={styles.profileAvatar} style={{ background: '#047857' }}>
                    {offer.seller?.initials || '—'}
                  </div>
                  <div>
                    <p className={styles.profileName}>
                      {offer.sellerName || offer.seller?.company || 'Seller name not provided'}
                      {offer.seller?.verified && (
                        <span className={styles.profileVerified}><ShieldCheck size={10} /> KYC-verified</span>
                      )}
                    </p>
                    <div className={styles.profileMeta}>
                      {offer.seller?.location && (
                        <span className={styles.profileMetaItem}><MapPin size={12} /> {offer.seller.location}</span>
                      )}
                      {offer.productCondition && (
                        <span className={styles.profileMetaItem}><Package size={12} /> {offerCategory || offer.productCondition}</span>
                      )}
                      {offer.seller?.memberSince && (
                        <span className={styles.profileMetaItem}><Calendar size={12} /> Member since {offer.seller.memberSince}</span>
                      )}
                      {!offer.seller?.verified && (
                        <span className={styles.profileMetaItem}>Business not verified yet</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Trust Indicators ── */}
            <div className={styles.card}>
              <p className={styles.cardTitle}>Trust & Transparency</p>
              <div className={styles.trustList}>
                {/* The badge is KYC approval. It used to say "verified with GSTIN", which the platform
                    does not check for every seller, and it fired for either party on the offer. */}
                {isSeller
                  ? (offer.buyer?.verified
                      ? <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Buyer business KYC-verified</div>
                      : <div className={styles.trustItem}><span className={styles.trustDot}>·</span> Buyer business not verified yet</div>)
                  : (offer.seller?.verified
                      ? <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Seller business KYC-verified</div>
                      : <div className={styles.trustItem}><span className={styles.trustDot}>·</span> Seller business not verified yet</div>)}
                {offer.productCondition && (
                  <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Category: {offerCategory || 'Not given'}</div>
                )}
                <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Every offer, counter and acceptance is recorded on the platform</div>
              </div>
            </div>
          </div>

          {/* ── Negotiation Timeline ── */}
          <div className={`${styles.card} ${styles.detailGridFull}`}>
            <p className={styles.cardTitle}>Negotiation History</p>
            <div className={styles.timeline}>
              {(offer.history || []).map((event, idx) => (
                <div key={event.id || idx} className={styles.timelineItem}>
                  <div className={`${styles.timelineDot} ${dotClass(event.actor, event.action)}`}>
                    {dotLabel(event.actor, event.action)}
                  </div>
                  <div className={styles.timelineContent}>
                    <p className={styles.timelineAction}>{event.action}</p>
                    {event.price != null && (
                      <span>
                        <span className={styles.timelinePrice}>{fmtPrice(event.price)}</span>
                        <span className={styles.timelineQty}>× {event.quantity} {unitLabel(offer.unit, event.quantity)}</span>
                      </span>
                    )}
                    {event.message && (
                      <p className={styles.timelineMessage}>"{event.message}"</p>
                    )}
                    <p className={styles.timelineTime}>
                      {formatDateShort(event.timestamp)} at {formatTimeShort(event.timestamp)}
                    </p>
                  </div>
                </div>
              ))}

              {/* What is actually being waited on - an RFQ that was never answered has no counter offer. */}
              {[OFFER_STATUS.ACCEPTED, OFFER_STATUS.REJECTED, OFFER_STATUS.EXPIRED].includes(offer.status) ? null : (
                <div className={styles.awaitingBanner}>
                  <MessageSquare size={16} />
                  {offer.type === 'RFQ' && [OFFER_STATUS.SUBMITTED, OFFER_STATUS.UNDER_REVIEW, OFFER_STATUS.PENDING].includes(offer.status)
                    ? (isSeller ? 'This buyer is waiting for your answer.' : 'Waiting for the seller to answer this request.')
                    : (isSeller ? 'Waiting for the buyer to respond to your offer.' : 'Waiting for your response to the seller\'s offer.')}
                </div>
              )}
            </div>
          </div>

          {/* ── Action Panel ── */}
          <div className={styles.actionPanel}>
            <p className={styles.actionPanelTitle}>
              {isSeller
                ? (offer.type === 'RFQ' && offer.status === OFFER_STATUS.PENDING
                    ? 'Respond to RFQ'
                    : 'Respond to this Request')
                : 'Your Response'}
            </p>

            {/* The server's reason was stored and never rendered, so a refused action looked like a
                dead button. It is the most useful text on the page when something fails. */}
            {actionError && (
              <div role="alert" style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.86rem', lineHeight: 1.5 }}>
                {actionError}
              </div>
            )}

            {/* The seller's answer to this request, with its terms and the way to answer it. */}
            {isRFQ && sellerQuote && (
              <div style={{ margin: '0 0 14px', padding: '14px 16px', borderRadius: 12, border: '1px solid #bbf7d0', background: '#f0fdf4' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: '0.95rem', color: '#065f46' }}>The seller's quote</strong>
                  <span style={{ fontSize: '0.8rem', color: '#047857' }}>{sellerQuote.status}</span>
                </div>
                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '8px 0 0', fontSize: '0.9rem', color: '#0f172a' }}>
                  <span><strong>{fmtINR(Number(sellerQuote.offerPrice) || 0)}</strong> per {unitLabel(sellerQuote.unit, 2)}</span>
                  <span>for <strong>{sellerQuote.quantity}</strong> {unitLabel(sellerQuote.unit, sellerQuote.quantity)}</span>
                  {sellerQuote.offerPrice && sellerQuote.quantity ? (
                    <span>total <strong>{fmtINR(Number(sellerQuote.offerPrice) * Number(sellerQuote.quantity))}</strong> before GST</span>
                  ) : null}
                </div>
                {sellerQuote.message && (
                  <p style={{ margin: '8px 0 0', fontSize: '0.87rem', color: '#334155' }}>{sellerQuote.message}</p>
                )}
                <Link
                  to={`/offers/${sellerQuote.id}`}
                  id="open-seller-quote-btn"
                  style={{ display: 'inline-block', marginTop: 10, padding: '8px 14px', borderRadius: 8, background: '#047857', color: '#fff', fontWeight: 700, fontSize: '0.86rem', textDecoration: 'none' }}
                >
                  Open the quote to accept, reject or counter
                </Link>
              </div>
            )}

            {/* The author has nothing to press here: the other party answers. Saying so beats a
                panel that silently disappears. */}
            {!canRespond && !offerSent && (
              <p style={{ margin: '0 0 12px', padding: '10px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', color: '#475569', fontSize: '0.86rem', lineHeight: 1.5 }}>
                {isRFQ && sellerQuote
                  ? 'The seller has answered this request. Open the quote above to accept, reject or counter it.'
                  : `You sent this ${isRFQ ? 'request' : 'offer'}. The other party accepts, rejects or counters it.`}
              </p>
            )}

            {/* Offer Sent success banner */}
            {offerSent && (
              <div className={styles.offerSentBanner}>
                <CheckCircle size={16} />
                <span>Offer sent. The buyer will be notified to review your commercial offer.</span>
              </div>
            )}

            {/* Seller: quote panel. A new RFQ arrives as "Submitted", so a condition that only
                accepted "Pending" hid this panel and the seller had to go back to the list. */}
            {isSeller && offer.type === 'RFQ' && [OFFER_STATUS.PENDING, OFFER_STATUS.SUBMITTED, OFFER_STATUS.UNDER_REVIEW, OFFER_STATUS.NEGOTIATING].includes(offer.status) && canRespond && !offerSent && (
              <>
                {!showSendOffer ? (
                  <div className={styles.actionBtns}>
                    <button
                      className={styles.btnAccept}
                      onClick={() => setConfirmAction('accept')}
                      id="seller-accept-rfq-btn"
                    >
                      <CheckCircle size={15} /> Accept as asked
                    </button>
                    <button
                      className={styles.btnCounter}
                      onClick={() => setShowSendOffer(true)}
                      id="seller-send-offer-btn"
                    >
                      <DollarSign size={15} /> Send quote
                    </button>
                    <button
                      className={styles.btnReject}
                      onClick={() => setConfirmAction('reject')}
                      id="seller-reject-rfq-btn"
                    >
                      <XCircle size={15} /> Reject RFQ
                    </button>
                  </div>
                ) : (
                  <div className={styles.counterFormWrap}>
                    <p className={styles.counterFormTitle}>Send Commercial Offer</p>
                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label className={styles.label} htmlFor="send-offer-price">Unit Price (₹) *</label>
                        <input
                          id="send-offer-price"
                          type="text"
                          inputMode="decimal"
                          className={styles.input}
                          value={sendOfferForm.offerPrice}
                          onChange={e => {
                            setSendOfferForm(f => ({ ...f, offerPrice: sanitiseAmount(e.target.value) }));
                            if (sendOfferErrors.offerPrice) setSendOfferErrors(err => { const n = {...err}; delete n.offerPrice; return n; });
                          }}
                          placeholder={`e.g. ${offer.targetPrice || offer.listedPrice || ''}`}
                        />
                        {sendOfferErrors.offerPrice && <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{sendOfferErrors.offerPrice}</span>}
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.label} htmlFor="send-offer-qty">Quantity *</label>
                        <input
                          id="send-offer-qty"
                          type="number"
                          className={styles.input}
                          value={sendOfferForm.quantity}
                          onChange={e => {
                            setSendOfferForm(f => ({ ...f, quantity: e.target.value }));
                            if (sendOfferErrors.quantity) setSendOfferErrors(err => { const n = {...err}; delete n.quantity; return n; });
                          }}
                          placeholder={offer.quantity?.toString()}
                        />
                        {sendOfferErrors.quantity && <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{sendOfferErrors.quantity}</span>}
                      </div>
                    </div>
                    {sendOfferForm.offerPrice && sendOfferForm.quantity && (
                      <div style={{ fontSize: '0.85rem', color: '#059669', fontWeight: 700, padding: '6px 0' }}>
                        Total Offer Value: {fmtINR(amountOf(sendOfferForm.offerPrice) * Number(sendOfferForm.quantity))}
                        <span style={{ color: '#6b7280', fontWeight: 400, marginLeft: 8 }}>
                          ({Number(sendOfferForm.quantity).toLocaleString('en-IN')} {unitLabel(offer.unit, sendOfferForm.quantity)} × ₹{Number(sendOfferForm.offerPrice).toLocaleString('en-IN')})
                        </span>
                      </div>
                    )}
                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label className={styles.label} htmlFor="send-offer-delivery">Delivery Timeline *</label>
                        <input
                          id="send-offer-delivery"
                          type="text"
                          className={styles.input}
                          value={sendOfferForm.deliveryTimeline}
                          onChange={e => {
                            setSendOfferForm(f => ({ ...f, deliveryTimeline: e.target.value }));
                            if (sendOfferErrors.deliveryTimeline) setSendOfferErrors(err => { const n = {...err}; delete n.deliveryTimeline; return n; });
                          }}
                          placeholder="e.g. Within 15 days"
                        />
                        {sendOfferErrors.deliveryTimeline && (
                      <span role="alert" style={{ fontSize: '0.72rem', color: '#dc2626' }}>{sendOfferErrors.deliveryTimeline}</span>
                    )}
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.label} htmlFor="send-offer-validity">Offer Validity (days) *</label>
                        <input
                          id="send-offer-validity"
                          type="number"
                          className={styles.input}
                          value={sendOfferForm.validFor}
                          onChange={e => {
                            setSendOfferForm(f => ({ ...f, validFor: e.target.value }));
                            if (sendOfferErrors.validFor) setSendOfferErrors(err => { const n = {...err}; delete n.validFor; return n; });
                          }}
                          min="1" max="30"
                        />
                        {sendOfferErrors.validFor && <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{sendOfferErrors.validFor}</span>}
                      </div>
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.label} htmlFor="send-offer-msg">Message to Buyer</label>
                      <textarea
                        id="send-offer-msg"
                        className={styles.textarea}
                        value={sendOfferForm.message}
                        onChange={e => {
                          setSendOfferForm(f => ({ ...f, message: e.target.value }));
                          if (sendOfferErrors.message) setSendOfferErrors(err => { const n = {...err}; delete n.message; return n; });
                        }}
                        placeholder="Share your commercial terms, delivery conditions, or any special notes for the buyer…"
                        rows={2}
                      />
                      {sendOfferErrors.message && (
                        <span style={{ fontSize: '0.72rem', color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                          <ShieldCheck size={12} /> {sendOfferErrors.message}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button className={styles.btnSendCounter} onClick={handleSendOffer} id="confirm-send-offer-btn">
                        <Send size={14} /> Send Offer to Buyer
                      </button>
                      <button className={styles.btnCounter} onClick={() => { setShowSendOffer(false); setSendOfferErrors({}); }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Accept RFQ confirm - same address requirement as accepting an offer */}
                {confirmAction === 'accept' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>
                      Confirm: accept this request at {fmtPrice(effectivePrice)} / {unitLabel(offer.unit, 2)} (excl. GST) for {offer.quantity} {unitLabel(offer.unit, offer.quantity)}? GST is added on the order at the rate for this category, and this creates the order.
                    </p>
                    <label htmlFor="accept-address-rfq" style={{ fontSize: '0.82rem', color: '#4b5563', fontWeight: 600 }}>
                      Delivery address for this order
                    </label>
                    <textarea
                      id="accept-address-rfq"
                      value={deliveryAddress}
                      onChange={(e) => { setDeliveryAddress(e.target.value); if (acceptError) setAcceptError(''); }}
                      rows={2}
                      placeholder="Where should the goods be delivered?"
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #d1d5db', fontSize: '0.88rem', fontFamily: 'inherit' }}
                    />
                    {deliveryAddress.length > 0 && deliveryAddress.trim().length < 10 && (
                      <span style={{ fontSize: '0.78rem', color: '#b91c1c' }}>
                        Add a full address (at least 10 characters) so the buyer and courier have somewhere to go.
                      </span>
                    )}
                    <div className={styles.actionBtns}>
                      <button
                        className={styles.btnAccept}
                        onClick={handleAccept}
                        id="confirm-accept-rfq-btn"
                        disabled={busy || deliveryAddress.trim().length < 10}
                        style={deliveryAddress.trim().length < 10 ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                      >
                        <CheckCircle size={14} /> Yes, Accept and Create Order
                      </button>
                      <button className={styles.btnCounter} onClick={() => setConfirmAction(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Reject RFQ confirm */}
                {confirmAction === 'reject' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>
                      Confirm: Reject this RFQ from {offer.buyerCompany || 'this buyer'}?
                    </p>
                    <div className={styles.actionBtns}>
                      <button className={styles.btnReject} onClick={handleReject} id="confirm-reject-rfq-btn">
                        <XCircle size={14} /> Yes, Reject RFQ
                      </button>
                      <button className={styles.btnCounter} onClick={() => setConfirmAction(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Standard buyer/seller canAct panel (Negotiating state) */}
            {/* confirmAction is deliberately not part of this condition: it used to unmount the whole
                panel the moment Accept was clicked, so the address form the accept needs never appeared
                and the click looked like it did nothing. */}
            {canRespond && !(isSeller && offer.type === 'RFQ') && !offerSent && !showSendOffer && (
            <>{!showCounter && confirmAction === null && (

              <div className={styles.actionBtns}>
                {!(isRFQ && !isSeller) && (
                  <button
                    className={styles.btnAccept}
                    onClick={() => setConfirmAction('accept')}
                    id="action-accept-btn"
                  >
                    <CheckCircle size={15} /> Accept
                  </button>
                )}
                <button
                  className={styles.btnReject}
                  onClick={() => setConfirmAction('reject')}
                  id="action-reject-btn"
                >
                  <XCircle size={15} /> Reject
                </button>
                {/* An RFQ carries no offer to counter, so the button used to dead-end on
                    "Offer not found." Sellers quote an RFQ from their offers list instead. */}
                {!isRFQ && (
                  <button
                    className={styles.btnCounter}
                    onClick={() => { setShowCounter(true); setConfirmAction(null); }}
                    id="action-counter-btn"
                  >
                    <RefreshCw size={14} /> Counter Offer
                  </button>
                )}
              </div>
            )}

            {/* Confirm Accept */}
            {confirmAction === 'accept' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>
                  Confirm: Accept this {offer.type} at {fmtPrice(effectivePrice)} / {unitLabel(offer.unit, 2)} (excl. GST)? GST is added on the order.
                </p>
                <label htmlFor="accept-address" style={{ fontSize: '0.82rem', color: '#4b5563', fontWeight: 600 }}>
                  Delivery address for this order
                </label>
                <textarea
                  id="accept-address"
                  value={deliveryAddress}
                  onChange={(e) => { setDeliveryAddress(e.target.value); if (acceptError) setAcceptError(''); }}
                  rows={2}
                  placeholder="Where should the goods be delivered?"
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #d1d5db', fontSize: '0.88rem', fontFamily: 'inherit' }}
                />
                {(acceptError || (deliveryAddress.length > 0 && deliveryAddress.trim().length < 10)) && (
                  <span role="alert" style={{ fontSize: '0.78rem', color: '#b91c1c' }}>
                    {acceptError || 'Add a full address (at least 10 characters) so the seller can dispatch it.'}
                  </span>
                )}
                <div className={styles.actionBtns}>
                  <button
                    className={styles.btnAccept}
                    onClick={() => {
                      if (deliveryAddress.trim().length < 10) {
                        setAcceptError('Add the full delivery address first: the seller cannot dispatch without it.');
                        return;
                      }
                      setAcceptError('');
                      handleAccept();
                    }}
                    id="confirm-accept-btn"
                  >
                    <CheckCircle size={14} /> Yes, Accept Deal
                  </button>
                  <button className={styles.btnCounter} onClick={() => setConfirmAction(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Confirm Reject */}
            {confirmAction === 'reject' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>
                  Confirm: Reject this {offer.type}?
                </p>
                <div className={styles.actionBtns}>
                  <button className={styles.btnReject} onClick={handleReject} id="confirm-reject-btn">
                    <XCircle size={14} /> Yes, Reject
                  </button>
                  <button className={styles.btnCounter} onClick={() => setConfirmAction(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Counter offer form */}
            {showCounter && (
              <div className={styles.counterFormWrap}>
                <p className={styles.counterFormTitle}>Send Counter Offer</p>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="counter-price">
                      Counter Price (₹/unit) *
                    </label>
                    <input
                      id="counter-price"
                      type="text"
                      inputMode="decimal"
                      className={styles.input}
                      value={counterForm.price}
                      onChange={e => {
                        setCounterForm(f => ({ ...f, price: sanitiseAmount(e.target.value) }));
                        if (counterErrors.price) setCounterErrors(err => { const n = {...err}; delete n.price; return n; });
                      }}
                      placeholder={effectivePrice?.toString() || '0'}
                    />
                    {counterErrors.price && (
                      <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{counterErrors.price}</span>
                    )}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="counter-qty">
                      Quantity *
                    </label>
                    <input
                      id="counter-qty"
                      type="number"
                      className={styles.input}
                      value={counterForm.quantity}
                      onChange={e => {
                        setCounterForm(f => ({ ...f, quantity: e.target.value }));
                        if (counterErrors.quantity) setCounterErrors(err => { const n = {...err}; delete n.quantity; return n; });
                      }}
                      placeholder={offer.quantity?.toString()}
                    />
                    {counterErrors.quantity && (
                      <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{counterErrors.quantity}</span>
                    )}
                  </div>
                </div>
                {counterForm.price && counterForm.quantity && (
                  <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600 }}>
                    Total: {fmtINR(Number(counterForm.price) * Number(counterForm.quantity))}
                  </div>
                )}
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="counter-msg">Message</label>
                  <textarea
                    id="counter-msg"
                    className={styles.textarea}
                    value={counterForm.message}
                    onChange={e => {
                      setCounterForm(f => ({ ...f, message: e.target.value }));
                      if (counterErrors.message) setCounterErrors(err => { const n = {...err}; delete n.message; return n; });
                    }}
                    placeholder="Explain your counter offer terms…"
                    rows={2}
                  />
                  {counterErrors.message && (
                    <span style={{ fontSize: '0.72rem', color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <ShieldCheck size={12} /> {counterErrors.message}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button className={styles.btnSendCounter} onClick={handleCounter} id="send-counter-btn">
                    <Send size={14} /> Send Counter Offer
                  </button>
                  <button className={styles.btnCounter} onClick={() => { setShowCounter(false); setCounterErrors({}); }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            </>
            )}
          </div>
        </>
      )}
    </div>
  );

  if (isSeller) {
    return <DashboardLayout>{Content}</DashboardLayout>;
  }

  return (
    <div className={styles.buyerPage}>
      <PublicNavbar variant="marketplace" />
      <div className={styles.buyerContent}>{Content}</div>
    </div>
  );
}
