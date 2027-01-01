import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart, Trash2, ShoppingBag, Eye, Send, ArrowRight,
  ShieldCheck, Package, MapPin, ChevronRight, Check
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ConditionBadge from '../../components/ui/ConditionBadge';
import { useCommerce } from '../../context/CommerceContext';
import styles from './WishlistPage.module.css';
import { formatINR } from '../../utils/currency.js';
import { unitLabel } from '../../utils/units.js';



export default function WishlistPage() {
  const { wishlist, wishlistCount, removeFromWishlist, moveToCart, isInCart } = useCommerce();

  return (
    <div className={styles.page}>
      <PublicNavbar />

      <main className={styles.main}>
        <div className={styles.container}>

          {/* Breadcrumbs */}
          <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/marketplace">Marketplace</Link>
            <ChevronRight size={14} />
            <span className={styles.breadcrumbCurrent}>Saved Wishlist</span>
          </nav>

          <div className={styles.headerRow}>
            <div>
              <h1 className={styles.pageTitle}>Saved Watchlist &amp; Wishlist</h1>
              <p className={styles.subtitle}>
                Track industrial equipment and material lots you are considering for procurement.
              </p>
            </div>
            <span className={styles.countBadge}>
              <Heart size={16} fill="#059669" color="#059669" />
              {wishlistCount} {wishlistCount === 1 ? 'item' : 'items'} saved
            </span>
          </div>

          {wishlist.length === 0 ? (
            <div className={styles.emptyCard}>
              <div className={styles.emptyIconWrap}>
                <Heart size={54} />
              </div>
              <h2>Your Wishlist is Empty</h2>
              <p>
                Save interesting surplus listings from the marketplace to keep track of pricing changes, RFQ responses, and stock availability.
              </p>
              <Link to="/marketplace" className={styles.exploreBtn}>
                Explore Surplus Inventory <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className={styles.grid}>
              {wishlist.map((product) => {
                // The saved item carries the seller the API returned; the local demo seller list is gone.
                const seller = product.seller || null;

                return (
                  <div key={product.id} className={styles.card}>
                    <div className={styles.imageWrap}>
                      {product.images?.[0] ? (
                        <img src={product.images[0]} alt={product.title} className={styles.image} loading="lazy" decoding="async" />
                      ) : (
                        <div className={styles.image} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', color: '#94a3b8', fontSize: 12, fontWeight: 600, letterSpacing: 0.6 }}>
                          NO PHOTO
                        </div>
                      )}
                      <button
                        type="button"
                        className={styles.removeBtn}
                        onClick={() => removeFromWishlist(product.id)}
                        title="Remove from wishlist"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className={styles.cardBody}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span className={styles.category}>{product.category}</span>
                        <ConditionBadge condition={product.condition} size="sm" />
                      </div>

                      <h3 className={styles.cardTitle}>
                        <Link to={`/marketplace/${product.id}`}>{product.title}</Link>
                      </h3>

                      {/* Seller Information */}
                      <p style={{ fontSize: '0.75rem', color: '#475569', margin: '2px 0 6px' }}>
                        Seller: <strong>{seller?.companyName || seller?.name || 'Seller name not given'}</strong>
                      </p>

                      {/* Location */}
                      <div className={styles.metaRow}>
                        {product.location?.display && (
                          <span className={styles.locationText}>
                            <MapPin size={12} /> {product.location.display}
                          </span>
                        )}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#047857', fontWeight: 600 }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                          Availability: In Stock
                        </div>
                      </div>

                      <div className={styles.stockRow}>
                        <Package size={13} />
                        <span>{product.quantity.toLocaleString('en-IN')} {unitLabel(product.unit, product.quantity)} available</span>
                        {product.moq && <span className={styles.moqBadge}>MOQ: {product.moq}</span>}
                      </div>

                      <div className={styles.priceRow}>
                        <div>
                          <span className={styles.price}>₹{formatINR(product.pricePerUnit)}</span>
                          <span className={styles.perUnit}> / {unitLabel(product.unit, 2)}</span>
                        </div>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          Lot: ₹{formatINR(product.pricePerUnit * product.quantity)}
                        </span>
                      </div>
                    </div>

                    <div className={styles.cardFooter}>
                      <Link
                        to={`/marketplace/${product.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          padding: '7px 10px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          color: '#334155',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          textDecoration: 'none',
                          flex: 1,
                        }}
                      >
                        <Eye size={13} /> View Details
                      </Link>
                      <button
                        type="button"
                        className={styles.cartBtn}
                        onClick={() => moveToCart(product.id)}
                        style={{ flex: 1 }}
                      >
                        <ShoppingBag size={14} />
                        {isInCart(product.id) ? 'Add More' : 'To Cart'}
                      </button>
                      <Link
                        to={`/offers/rfq/new/${product.id}`}
                        className={styles.rfqBtn}
                        style={{ flex: 1 }}
                      >
                        <Send size={13} /> RFQ
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
}
