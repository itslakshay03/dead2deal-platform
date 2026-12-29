import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, ArrowRight, CheckCircle, Clock, XCircle, RefreshCw } from 'lucide-react';
import { loadOffers, OFFER_STATUS, formatTimestamp } from '../../../data/offers';
import styles from './OffersTable.module.css';

function formatCurrency(v) {
  if (!v) return '—';
  if (v >= 100000) return `₹${(v / 100000).toFixed(2)}L`;
  return `₹${v.toLocaleString('en-IN')}`;
}

const statusConfig = {
  [OFFER_STATUS.PENDING]:     { bg: '#e0f2fe', color: '#0369a1', icon: <MessageSquare size={10} />, label: 'Pending'     },
  [OFFER_STATUS.NEGOTIATING]: { bg: '#fef3c7', color: '#92400e', icon: <RefreshCw size={10} />,     label: 'Negotiating' },
  [OFFER_STATUS.ACCEPTED]:    { bg: '#dcfce7', color: '#15803d', icon: <CheckCircle size={10} />,   label: 'Accepted'    },
  [OFFER_STATUS.REJECTED]:    { bg: '#fee2e2', color: '#b91c1c', icon: <XCircle size={10} />,       label: 'Rejected'    },
  [OFFER_STATUS.EXPIRED]:     { bg: '#f3f4f6', color: '#6b7280', icon: <XCircle size={10} />,       label: 'Expired'     },
};

const STATUS_FILTERS = ['All', OFFER_STATUS.PENDING, OFFER_STATUS.NEGOTIATING, OFFER_STATUS.ACCEPTED, OFFER_STATUS.EXPIRED];

export default function OffersTable() {
  const [statusFilter, setStatusFilter] = useState('All');

  const allOffers = loadOffers();
  const filtered = statusFilter === 'All'
    ? allOffers
    : allOffers.filter(o => o.status === statusFilter);

  const pendingCount     = allOffers.filter(o => o.status === OFFER_STATUS.PENDING).length;
  const negotiatingCount = allOffers.filter(o => o.status === OFFER_STATUS.NEGOTIATING).length;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>
            <MessageSquare size={17} className={styles.titleIcon} />
            Offers &amp; RFQs
            {(pendingCount + negotiatingCount) > 0 && (
              <span style={{
                marginLeft: 8, background: '#dc2626', color: '#fff',
                borderRadius: '50%', width: 18, height: 18, fontSize: '0.62rem',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700,
              }}>
                {pendingCount + negotiatingCount}
              </span>
            )}
          </h2>
          <p className={styles.sectionSub}>Recent buyer activity — requests and offers requiring your attention</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <Link
            to="/offers"
            id="view-all-offers-link"
            style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            View All <ArrowRight size={13} />
          </Link>
          <div className={styles.filterRow}>
            {STATUS_FILTERS.map(f => (
              <button
                key={f}
                className={`${styles.filterBtn} ${statusFilter === f ? styles.filterBtnActive : ''}`}
                onClick={() => setStatusFilter(f)}
              >
                {f === OFFER_STATUS.NEGOTIATING ? 'Negotiating' : f}
                {f !== 'All' && (
                  <span className={styles.filterCount}>
                    {allOffers.filter(o => o.status === f).length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Type</th>
              <th className={styles.th}>Buyer</th>
              <th className={styles.th}>Product</th>
              <th className={styles.th}>Quantity</th>
              <th className={styles.th}>Offer / Target Price</th>
              <th className={styles.th}>Status</th>
              <th className={styles.th}>Received</th>
              <th className={styles.th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 8).map(item => {
              const sc = statusConfig[item.status] || statusConfig[OFFER_STATUS.PENDING];
              const price = item.offerPrice ?? item.targetPrice;
              return (
                <tr key={item.id} className={styles.tr}>
                  <td className={styles.td}>
                    <span className={`${styles.typeBadge} ${item.type === 'RFQ' ? styles.typeRFQ : styles.typeOffer}`}>
                      {item.type}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <div className={styles.buyerCell}>
                      <p className={styles.buyerName}>
                        {item.buyerCompany || item.buyer || 'Buyer'}
                        {item.verified && <span className={styles.verifiedDot} title="Verified" />}
                      </p>
                      <span className={styles.buyerLoc}>{item.buyerLocation || item.deliveryLocation || '—'}</span>
                    </div>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.productCell}>{item.productTitle || item.product}</span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.qtyCell}>{item.quantity} units</span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.priceCell}>
                      {price != null
                        ? <><strong>{formatCurrency(price)}</strong> <span className={styles.priceType}>{item.offerPrice ? 'offer' : 'target'}</span></>
                        : '—'
                      }
                    </span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.statusBadge} style={{ background: sc.bg, color: sc.color }}>
                      {sc.icon}
                      {sc.label}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <div className={styles.dateCell}>
                      <span className={styles.date}>{formatTimestamp(item.submittedAt) || item.receivedDate || '—'}</span>
                      {item.expiresIn && (
                        <span className={styles.expires}><Clock size={10} /> Expires in {item.expiresIn}</span>
                      )}
                    </div>
                  </td>
                  <td className={styles.td}>
                    <div className={styles.actionBtns}>
                      <Link to={`/offers/${item.id}`} className={styles.viewBtn} id={`dash-offer-view-${item.id}`}>
                        View
                      </Link>
                      {item.status !== OFFER_STATUS.EXPIRED && item.status !== OFFER_STATUS.ACCEPTED && item.status !== OFFER_STATUS.REJECTED && (
                        <Link to={`/offers/${item.id}`} className={styles.respondBtn} id={`dash-offer-respond-${item.id}`}>
                          Respond <ArrowRight size={11} />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af', fontSize: '0.85rem' }}>
                  No requests match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
