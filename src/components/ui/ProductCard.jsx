import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Package, ShieldCheck, TrendingUp, FileText, Eye } from 'lucide-react';
import ConditionBadge from './ConditionBadge';
import { sellers } from '../../data/sellers';
import styles from './ProductCard.module.css';

const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount);

const demandConfig = {
  'Very High Demand': { className: 'demandHigh', label: 'Very High Demand' },
  'High Demand':      { className: 'demandHigh', label: 'High Demand' },
  'Moderate Demand':  { className: 'demandMid',  label: 'Moderate Demand' },
  'Recovery Opportunity': { className: 'demandRec', label: 'Recovery Opportunity' },
};

export default function ProductCard({ product }) {
  const seller = sellers.find(s => s.id === product.sellerId);
  const demand = demandConfig[product.demandSignal] || demandConfig['Moderate Demand'];
  const totalEvidence =
    (product.evidenceFiles?.photos || 0) +
    (product.evidenceFiles?.videos || 0) +
    (product.evidenceFiles?.invoiceAvailable ? 1 : 0);

  return (
    <article className={styles.card} aria-label={`${product.title} listing`}>

      {/* ── Image Area ─────────────────────────────────── */}
      <div className={styles.imageWrap}>
        <img
          src={product.images[0]}
          alt={product.title}
          className={styles.image}
          loading="lazy"
          onError={e => {
            e.target.src = 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=400&q=60';
          }}
        />
        {/* Badges overlay */}
        <div className={styles.imageBadges}>
          {seller?.verified && (
            <span className={styles.verifiedBadge}>
              <ShieldCheck size={11} strokeWidth={2.5} />
              Verified Seller
            </span>
          )}
          {product.featured && (
            <span className={styles.featuredBadge}>Featured</span>
          )}
        </div>
        {/* Demand signal */}
        {product.demandSignal && (
          <span className={`${styles.demandBadge} ${styles[demand.className]}`}>
            <TrendingUp size={10} strokeWidth={2.5} />
            {product.demandSignal}
          </span>
        )}
      </div>

      {/* ── Card Body ──────────────────────────────────── */}
      <div className={styles.body}>

        {/* Category */}
        <span className={styles.category}>{product.category}</span>

        {/* Title */}
        <h3 className={styles.title}>
          <Link to={`/marketplace/${product.id}`} className={styles.titleLink}>
            {product.title}
          </Link>
        </h3>

        {/* Seller */}
        <p className={styles.seller}>
          {seller?.companyName || 'Unknown Seller'}
        </p>

        {/* Meta row — location + quantity */}
        <div className={styles.metaRow}>
          <span className={styles.metaItem}>
            <MapPin size={12} strokeWidth={2} />
            {product.location?.display || 'India'}
          </span>
          <span className={styles.metaItem}>
            <Package size={12} strokeWidth={2} />
            {product.quantity.toLocaleString('en-IN')} units available
          </span>
        </div>

        {/* Condition */}
        <ConditionBadge condition={product.condition} size="sm" />

        {/* Evidence indicator */}
        {totalEvidence > 0 && (
          <span className={styles.evidence}>
            <FileText size={11} />
            {totalEvidence} supporting document{totalEvidence !== 1 ? 's' : ''} available
          </span>
        )}

        {/* Price */}
        <div className={styles.priceRow}>
          <div>
            <span className={styles.price}>₹{formatINR(product.pricePerUnit)}</span>
            <span className={styles.perUnit}> / unit</span>
          </div>
          {product.moq && (
            <span className={styles.moq}>MOQ: {product.moq} units</span>
          )}
        </div>
      </div>

      {/* ── Card Footer — Actions ───────────────────────── */}
      <div className={styles.footer}>
        <Link
          to={`/marketplace/${product.id}`}
          className={styles.btnView}
          id={`view-details-${product.id}`}
          aria-label={`View details for ${product.title}`}
        >
          <Eye size={14} />
          View Details
        </Link>
        <Link
          to={`/marketplace/${product.id}`}
          className={styles.btnRFQ}
          id={`send-rfq-${product.id}`}
          aria-label={`Send RFQ for ${product.title}`}
        >
          Send RFQ
        </Link>
      </div>
    </article>
  );
}
