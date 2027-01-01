import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Package, ShieldCheck, FileText, Eye, Heart, ShoppingCart, Check } from 'lucide-react';
import ConditionBadge from './ConditionBadge';
import { useCommerce } from '../../context/CommerceContext';
import { useAuth } from '../../context/AuthContext';
import styles from './ProductCard.module.css';
import { formatINR } from '../../utils/currency.js';



export default function ProductCard({ product }) {
  const { toggleWishlist, isInWishlist, toggleCart, isInCart } = useCommerce();
  const { isBuyer } = useAuth();
  const navigate = useNavigate();
  const [justAdded, setJustAdded] = useState(false);
  // Only the seller the API returns. A demo seller used to fill the gap, which made the same card
  // show a verified company for a seller whose own record said it was not verified.
  const seller = product.seller
    ? { companyName: product.seller.name, verified: Boolean(product.seller.isVerified), city: product.seller.city }
    : null;
  const isWishlisted = isInWishlist(product.id);
  const inCart = isInCart(product.id);

  const totalEvidence =
    (product.evidenceFiles?.photos || 0) +
    (product.evidenceFiles?.videos || 0) +
    (product.evidenceFiles?.invoiceAvailable ? 1 : 0);

  const lotValue = product.pricePerUnit * product.quantity;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isBuyer) {
      navigate('/login', { state: { from: { pathname: `/marketplace/${product.id}` } } });
      return;
    }
    toggleCart(product, product.moq || 1);
    if (!inCart) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    } else {
      setJustAdded(false);
    }
  };

  return (
    <article className={styles.card} aria-label={`${product.title} listing`}>

      {/* ── Image Area ─────────────────────────────────── */}
      <div className={styles.imageWrap}>
        {product.images?.[0] ? (
        <img
          src={product.images[0]}
          alt={product.title}
          className={styles.image}
          loading="lazy"
          decoding="async"
          onError={e => {
            // A listing with no usable photo shows no photo; a stock image would be a claim
            // about goods nobody has seen.
            e.target.style.display = 'none';
          }}
        />
        ) : (
          <div className={styles.imagePlaceholder}>No photo</div>
        )}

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

        {/* Top-right quick actions: Wishlist & Cart */}
        <div className={styles.topRightActions}>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!isBuyer) {
                navigate('/login', { state: { from: { pathname: `/marketplace/${product.id}` } } });
                return;
              }
              toggleWishlist(product);
            }}
            className={styles.iconTouchBtn}
            title={isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
            aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          >
            <span className={`${styles.iconCircle} ${isWishlisted ? styles.iconCircleWishlisted : ''}`}>
              <Heart size={14} fill={isWishlisted ? '#059669' : 'none'} color={isWishlisted ? '#059669' : '#64748b'} />
            </span>
          </button>
          <button
            type="button"
            onClick={handleAddToCart}
            className={styles.iconTouchBtn}
            title={inCart ? 'Remove from Cart' : 'Add to Cart'}
            aria-label={inCart ? 'Remove from Cart' : 'Add to Cart'}
          >
            <span className={`${styles.iconCircle} ${justAdded ? styles.iconCircleSuccess : inCart ? styles.iconCircleActive : ''}`}>
              {justAdded ? <Check size={13} color="#059669" strokeWidth={3} /> : <ShoppingCart size={13} color={inCart ? '#059669' : '#64748b'} />}
            </span>
          </button>
        </div>

        {/* Availability Badge */}
        <span className={styles.availabilityBadge}>
          <span className={styles.stockDot} />
          In Stock · Ready to Ship
        </span>
      </div>

      {/* ── Card Body ──────────────────────────────────── */}
      <div className={styles.body}>

        {/* Category & Condition row */}
        <div className={styles.categoryRow}>
          <span className={styles.category}>{product.category}</span>
          <ConditionBadge condition={product.condition} size="sm" />
        </div>

        {/* Title */}
        <h2 className={styles.title}>
          <Link to={`/marketplace/${product.id}`} className={styles.titleLink}>
            {product.title}
          </Link>
        </h2>

        {/* Seller Info */}
        <p className={styles.seller}>
          Sold by <strong>{seller?.companyName || seller?.name || 'Seller name not given'}</strong>
        </p>

        {/* Meta row — Location & Quantity */}
        <div className={styles.metaRow}>
          <span className={styles.metaItem}>
            <MapPin size={12} strokeWidth={2} />
            {product.location?.display || 'All India'}
          </span>
          <span className={styles.metaItem}>
            <Package size={12} strokeWidth={2} />
            <strong>{product.quantity.toLocaleString('en-IN')} {Number(product.quantity) === 1 ? 'unit' : 'units'}</strong> available
          </span>
        </div>

        {/* Evidence indicator */}
        {totalEvidence > 0 && (
          <span className={styles.evidence}>
            <FileText size={11} />
            {totalEvidence} verified document{totalEvidence !== 1 ? 's' : ''} on record
          </span>
        )}

        {/* Price & Lot Value */}
        <div className={styles.priceRow}>
          <div>
            <div className={styles.unitPriceWrap}>
              <span className={styles.price}>₹{formatINR(product.pricePerUnit)}</span>
              <span className={styles.perUnit}> / unit</span>
            </div>
            <div className={styles.lotValue}>
              Total Lot: ₹{formatINR(lotValue)}
            </div>
          </div>
          {product.moq && (
            <span className={styles.moq}>MOQ: {Number(product.moq).toLocaleString('en-IN')} {Number(product.moq) === 1 ? 'unit' : 'units'}</span>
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
          <Eye size={13} />
          View Details
        </Link>
        <Link
          to={`/offers/rfq/new/${product.id}`}
          className={styles.btnRFQ}
          id={`send-rfq-${product.id}`}
          aria-label={`Request quote for ${product.title}`}
        >
          Request Quote
        </Link>
      </div>
    </article>
  );
}
