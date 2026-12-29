import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Clock, MessageSquare, ChevronDown } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import {
  loadOffers, OFFER_STATUS, MOCK_BUYERS,
  formatTimestamp, getDaysRemaining, sortOffers,
} from '../../data/offers';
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
function OffersTable({ offers, isSeller }) {
  const navigate = useNavigate();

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

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Type</th>
            {isSeller ? <th>Buyer</th> : <th>Seller</th>}
            <th>Product</th>
            <th>Quantity</th>
            <th>Buyer Message</th>
            <th>{isSeller ? 'Pricing & Offers' : 'Your Price / Target'}</th>
            <th>Submitted</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {offers.map(offer => {
            const buyer = MOCK_BUYERS[offer.buyerId];
            const price = offer.offerPrice ?? offer.targetPrice;
            const daysLeft = getDaysRemaining(offer.expiresAt);
            const sc = STATUS_CLASS[offer.status] || styles.statusPending;

            // Find seller responses and counter offers from history
            const sellerHistory = offer.history?.filter(h => h.actor === 'seller');
            const latestSellerOffer = sellerHistory?.length ? sellerHistory[sellerHistory.length - 1].price : null;
            const counterHistory = offer.history?.filter(h => h.action?.includes('Counter'));
            const latestCounter = counterHistory?.length ? counterHistory[counterHistory.length - 1].price : null;
            const msgSnippet = offer.message || offer.history?.[0]?.message || 'RFQ inquiry received.';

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
                        ? (buyer?.company || offer.buyerCompany || 'Buyer')
                        : offer.sellerName}
                      {buyer?.verified && isSeller && (
                        <span className={styles.verifiedDot} title="Verified Business" />
                      )}
                    </span>
                    <span className={styles.entityLoc}>
                      {isSeller
                        ? (buyer?.location || offer.deliveryLocation || '—')
                        : (offer.deliveryLocation || '—')}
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
                    {offer.quantity?.toLocaleString('en-IN')} units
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
    </div>
  );
}

/* ── Main OffersPage ─────────────────────────────────────────── */
export default function OffersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isSeller = user?.role === 'seller';

  const allOffers = loadOffers();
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
        (MOCK_BUYERS[o.buyerId]?.company?.toLowerCase().includes(q)) ||
        o.buyerCompany?.toLowerCase().includes(q) ||
        o.sellerName?.toLowerCase().includes(q)
      );
    }
    return sortOffers(list, sortBy);
  }, [allOffers, activeTab, search, sortBy]);

  /* ── Summary card counts ── */
  const newCount       = allOffers.filter(o => o.status === OFFER_STATUS.PENDING).length;
  const negotiateCount = allOffers.filter(o => o.status === OFFER_STATUS.NEGOTIATING).length;
  const acceptedCount  = allOffers.filter(o => o.status === OFFER_STATUS.ACCEPTED).length;
  const potentialValue = allOffers
    .filter(o => [OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING].includes(o.status))
    .reduce((acc, o) => acc + ((o.offerPrice || o.targetPrice || 0) * (o.quantity || 0)), 0);

  const buyerActive   = allOffers.filter(o => [OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING].includes(o.status)).length;
  const buyerCounters = allOffers.filter(o => o.status === OFFER_STATUS.NEGOTIATING).length;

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
              <p className={styles.summaryLabel}>Total Value</p>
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
      <OffersTable offers={filtered} isSeller={isSeller} />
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
