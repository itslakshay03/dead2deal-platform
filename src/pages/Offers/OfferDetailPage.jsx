import React, { useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, XCircle, RefreshCw, ShieldCheck,
  MapPin, Package, Clock, Calendar, MessageSquare, Send, DollarSign,
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import {
  getOfferById, respondToOffer, sellerSendOffer, OFFER_STATUS, MOCK_BUYERS,
  formatTimeShort, formatDateShort, getDaysRemaining,
} from '../../data/offers';
import { NOTIF_TYPE } from '../../data/notifications';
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
          <span className={styles.dealValue}>{offer.quantity?.toLocaleString('en-IN')} units</span>
        </div>
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Agreed Price</span>
          <span className={`${styles.dealValue} ${styles.dealValueGreen}`}>{fmtPrice(agreedPrice)} / unit</span>
        </div>
        {total && (
          <div className={styles.dealRow}>
            <span className={styles.dealLabel}>Total Deal Value</span>
            <span className={`${styles.dealValue} ${styles.dealValueGreen}`}>{fmtINR(total)}</span>
          </div>
        )}
        <div className={styles.dealRow}>
          <span className={styles.dealLabel}>Buyer</span>
          <span className={styles.dealValue}>{MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany || '—'}</span>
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
            Payment & Escrow will be available in the next transaction phase.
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
  const { triggerWorkflowNotif } = useNotifications();
  const isSeller = user?.role === 'seller';

  const [offer, setOffer] = useState(() => getOfferById(id));
  const [showCounter,    setShowCounter]    = useState(false);
  const [confirmAction,  setConfirmAction]  = useState(null); // 'accept' | 'reject'
  const [counterForm,    setCounterForm]    = useState({ price: '', quantity: offer?.quantity || '', message: '' });
  const [counterErrors,  setCounterErrors]  = useState({});

  // Seller Send Offer panel (shown when seller views a Pending RFQ)
  const [showSendOffer,  setShowSendOffer]  = useState(false);
  const [sendOfferForm,  setSendOfferForm]  = useState({
    offerPrice: '', quantity: offer?.quantity || '', deliveryTimeline: '', validFor: '7', message: ''
  });
  const [sendOfferErrors, setSendOfferErrors] = useState({});
  const [offerSent, setOfferSent] = useState(false);

  const refresh = useCallback(() => {
    setOffer(getOfferById(id));
  }, [id]);

  if (!offer) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center' }}>
        <h2>Request not found</h2>
        <Link to="/offers" style={{ color: '#059669' }}>← Back to Offers</Link>
      </div>
    );
  }

  const buyer  = MOCK_BUYERS[offer.buyerId];
  const daysLeft = getDaysRemaining(offer.expiresAt);
  const effectivePrice = offer.offerPrice ?? offer.targetPrice;
  const totalValue = effectivePrice && offer.quantity ? effectivePrice * offer.quantity : null;
  const canAct = [OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING].includes(offer.status);
  const actorRole = isSeller ? 'seller' : 'buyer';

  /* ── Actions ── */
  const handleAccept = () => {
    const updated = respondToOffer(id, {
      action: 'accept',
      price: effectivePrice,
      quantity: offer.quantity,
      message: 'Deal accepted.',
      actorRole,
    });
    setOffer(updated);
    setConfirmAction(null);
    // Notify the other party
    const targetRole = isSeller ? 'buyer' : 'seller';
    triggerWorkflowNotif(targetRole, NOTIF_TYPE.OFFER_ACCEPTED, {
      offerId: id,
      productTitle: offer.productTitle,
      quantity: offer.quantity,
      buyerCompany: MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany || 'Buyer',
      sellerName: offer.sellerName,
    });
  };

  const handleReject = () => {
    const updated = respondToOffer(id, {
      action: 'reject',
      price: effectivePrice,
      quantity: offer.quantity,
      message: 'Request declined.',
      actorRole,
    });
    setOffer(updated);
    setConfirmAction(null);
    // Notify the other party
    const targetRole = isSeller ? 'buyer' : 'seller';
    triggerWorkflowNotif(targetRole, NOTIF_TYPE.OFFER_REJECTED, {
      offerId: id,
      productTitle: offer.productTitle,
      quantity: offer.quantity,
      buyerCompany: MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany || 'Buyer',
      sellerName: offer.sellerName,
    });
  };

  const validateCounter = () => {
    const e = {};
    if (!counterForm.price || Number(counterForm.price) <= 0) e.price = 'Enter a valid counter price.';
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
    const updated = respondToOffer(id, {
      action: 'counter',
      price: Number(counterForm.price),
      quantity: Number(counterForm.quantity),
      message: counterForm.message || '',
      actorRole,
    });
    setOffer(updated);
    setShowCounter(false);
    setCounterForm({ price: '', quantity: offer.quantity || '', message: '' });
    setCounterErrors({});
    // Notify the other party
    const targetRole = isSeller ? 'buyer' : 'seller';
    triggerWorkflowNotif(targetRole, NOTIF_TYPE.COUNTER_OFFER_RECEIVED, {
      offerId: id,
      productTitle: offer.productTitle,
      quantity: Number(counterForm.quantity),
      unitPrice: Number(counterForm.price),
      actorCompany: isSeller ? offer.sellerName : (MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany),
      sellerName: offer.sellerName,
      buyerCompany: MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany,
    });
  };

  /* ── Seller: Send Offer in response to RFQ ── */
  const validateSendOffer = () => {
    const e = {};
    if (!sendOfferForm.offerPrice || Number(sendOfferForm.offerPrice) <= 0)
      e.offerPrice = 'Enter a valid offer price.';
    if (!sendOfferForm.quantity || Number(sendOfferForm.quantity) <= 0)
      e.quantity = 'Enter a valid quantity.';
    if (!sendOfferForm.deliveryTimeline)
      e.deliveryTimeline = 'Delivery timeline is required.';
    if (!sendOfferForm.validFor || Number(sendOfferForm.validFor) <= 0)
      e.validFor = 'Enter a valid offer validity (days).';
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
    const updated = sellerSendOffer(id, {
      offerPrice:       Number(sendOfferForm.offerPrice),
      quantity:         Number(sendOfferForm.quantity),
      deliveryTimeline: sendOfferForm.deliveryTimeline,
      validFor:         Number(sendOfferForm.validFor),
      message:          sendOfferForm.message,
    });
    setOffer(updated);
    setShowSendOffer(false);
    setOfferSent(true);
    // Notify buyer
    triggerWorkflowNotif('buyer', NOTIF_TYPE.OFFER_RECEIVED, {
      offerId: id,
      productTitle: offer.productTitle,
      quantity: Number(sendOfferForm.quantity),
      unitPrice: Number(sendOfferForm.offerPrice),
      sellerName: offer.sellerName,
      buyerCompany: MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany,
    });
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
          <span className={styles.detailId}>{offer.id}</span>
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
                <img
                  src={offer.productImage}
                  alt={offer.productTitle}
                  className={styles.productThumb}
                  onError={e => { e.target.src = 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=160&q=60'; }}
                />
                <div className={styles.productInfo}>
                  <p className={styles.productName}>{offer.productTitle}</p>
                  <span className={styles.productCond}>
                    <ShieldCheck size={11} /> {offer.productCondition}
                  </span>
                  <div className={styles.productMeta}>
                    <span className={styles.productMetaRow}>
                      <Package size={12} />
                      Available: <strong>{offer.availableQty?.toLocaleString('en-IN')} units</strong>
                    </span>
                    <span className={styles.productMetaRow}>
                      Listed at: <strong>{fmtPrice(offer.listedPrice)} / unit</strong>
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
                  <span className={styles.dataValue}>{offer.quantity?.toLocaleString('en-IN')} units</span>
                </div>
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>
                    {offer.type === 'RFQ' ? 'Target Price' : 'Offered Price'}
                  </span>
                  <span className={`${styles.dataValueLg} ${styles.dataValueGreen}`}>
                    {fmtPrice(effectivePrice)}
                    {effectivePrice != null && <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--color-gray-400)' }}> / unit</span>}
                  </span>
                </div>
                <div className={styles.dataRow}>
                  <span className={styles.dataLabel}>Listed Price</span>
                  <span className={styles.dataValue}>{fmtPrice(offer.listedPrice)} / unit</span>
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
                  <span className={styles.dataLabel}>Buyer Message</span>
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
                      <span className={styles.profileMetaItem}><MapPin size={12} /> {buyer.location}</span>
                      <span className={styles.profileMetaItem}><Package size={12} /> {buyer.category}</span>
                      <span className={styles.profileMetaItem}><CheckCircle size={12} /> {buyer.previousDeals} previous deals on Dead2Deal</span>
                      <span className={styles.profileMetaItem}><Calendar size={12} /> Member since {buyer.memberSince}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.card}>
                <p className={styles.cardTitle}>Seller Profile</p>
                <div className={styles.profileRow}>
                  <div className={styles.profileAvatar} style={{ background: '#059669' }}>KI</div>
                  <div>
                    <p className={styles.profileName}>
                      {offer.sellerName}
                      <span className={styles.profileVerified}><ShieldCheck size={10} /> Verified</span>
                    </p>
                    <div className={styles.profileMeta}>
                      <span className={styles.profileMetaItem}><MapPin size={12} /> Noida, UP</span>
                      <span className={styles.profileMetaItem}><Package size={12} /> Industrial Machinery</span>
                      <span className={styles.profileMetaItem}><Calendar size={12} /> Seller since Mar 2023</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Trust Indicators ── */}
            <div className={styles.card}>
              <p className={styles.cardTitle}>Trust & Transparency</p>
              <div className={styles.trustList}>
                <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Business Verified</div>
                <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Seller-Declared Condition</div>
                <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> Seller-Provided Evidence Available</div>
                <div className={styles.trustItem}><span className={styles.trustDot}>✓</span> B2B Transaction Record</div>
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
                        <span className={styles.timelineQty}>× {event.quantity} units</span>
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

              {/* Awaiting response indicator */}
              <div className={styles.awaitingBanner}>
                <MessageSquare size={16} />
                {offer.status === OFFER_STATUS.PENDING
                  ? (isSeller ? 'Awaiting your response to the buyer\'s request.' : 'Awaiting seller response.')
                  : (isSeller ? 'Awaiting buyer\'s decision on your counter offer.' : 'Awaiting your response to the seller\'s counter.')}
              </div>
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

            {/* Offer Sent success banner */}
            {offerSent && (
              <div className={styles.offerSentBanner}>
                <CheckCircle size={16} />
                <span>Offer sent. The buyer will be notified to review your commercial offer.</span>
              </div>
            )}

            {/* Seller: Send Offer panel (visible when seller sees a Pending RFQ) */}
            {isSeller && offer.type === 'RFQ' && offer.status === OFFER_STATUS.PENDING && !offerSent && (
              <>
                {!showSendOffer ? (
                  <div className={styles.actionBtns}>
                    <button
                      className={styles.btnAccept}
                      onClick={() => setShowSendOffer(true)}
                      id="seller-send-offer-btn"
                    >
                      <DollarSign size={15} /> Send Offer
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
                          type="number"
                          className={styles.input}
                          value={sendOfferForm.offerPrice}
                          onChange={e => {
                            setSendOfferForm(f => ({ ...f, offerPrice: e.target.value }));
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
                        Total Offer Value: {fmtINR(Number(sendOfferForm.offerPrice) * Number(sendOfferForm.quantity))}
                        <span style={{ color: '#6b7280', fontWeight: 400, marginLeft: 8 }}>
                          ({Number(sendOfferForm.quantity).toLocaleString('en-IN')} units × ₹{Number(sendOfferForm.offerPrice).toLocaleString('en-IN')})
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
                        {sendOfferErrors.deliveryTimeline && <span style={{ fontSize: '0.72rem', color: '#dc2626' }}>{sendOfferErrors.deliveryTimeline}</span>}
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

                {/* Reject RFQ confirm */}
                {confirmAction === 'reject' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>
                      Confirm: Reject this RFQ from {MOCK_BUYERS[offer.buyerId]?.company || offer.buyerCompany}?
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
            {(!isSeller || offer.type !== 'RFQ' || offer.status !== OFFER_STATUS.PENDING) && !offerSent && !showSendOffer && confirmAction === null && (
            <>{!showCounter && confirmAction === null && (

              <div className={styles.actionBtns}>
                <button
                  className={styles.btnAccept}
                  onClick={() => setConfirmAction('accept')}
                  id="action-accept-btn"
                >
                  <CheckCircle size={15} /> Accept
                </button>
                <button
                  className={styles.btnReject}
                  onClick={() => setConfirmAction('reject')}
                  id="action-reject-btn"
                >
                  <XCircle size={15} /> Reject
                </button>
                <button
                  className={styles.btnCounter}
                  onClick={() => { setShowCounter(true); setConfirmAction(null); }}
                  id="action-counter-btn"
                >
                  <RefreshCw size={14} /> Counter Offer
                </button>
              </div>
            )}

            {/* Confirm Accept */}
            {confirmAction === 'accept' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#374151', fontWeight: 600 }}>
                  Confirm: Accept this {offer.type} at {fmtPrice(effectivePrice)} / unit?
                </p>
                <div className={styles.actionBtns}>
                  <button className={styles.btnAccept} onClick={handleAccept} id="confirm-accept-btn">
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
                      type="number"
                      className={styles.input}
                      value={counterForm.price}
                      onChange={e => {
                        setCounterForm(f => ({ ...f, price: e.target.value }));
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
