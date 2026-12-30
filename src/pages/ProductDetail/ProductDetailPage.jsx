import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck, Box, Check, ChevronRight, CircleCheck,
  FileCheck2, FileText, LogIn, MapPin,
  Minus, Package, Plus, ShieldCheck, ShoppingCart, Star, Tag, UserRound,
  X, Zap,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ImageGallery from '../../components/ui/ImageGallery';
import RFQModal from '../../components/ui/RFQModal';
import OfferModal from '../../components/ui/OfferModal';
import { getProductById as fetchProductById } from '../../services/productService';
import { toCardProduct } from '../../services/marketplaceService';
import { getSellerById } from '../../data/sellers';
import { useAuth } from '../../context/AuthContext';
import { useCommerce } from '../../context/CommerceContext';
import styles from './ProductDetailPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

const formatINR = (value) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);

const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
});

const TABS = [
  ['specifications', 'Specifications'],
  ['media', 'Photos & Videos'],
  ['seller', 'Seller Information'],
  ['shipping', 'Shipping & Delivery'],
  ['reviews', 'Reviews'],
];

function ProductNotFound() {
  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />
      <main className={styles.notFound}>
        <Package size={52} />
        <h1>Listing Not Found</h1>
        <p>This listing may have been removed, expired, or the link is incorrect.</p>
        <Link to="/marketplace">Back to Marketplace</Link>
      </main>
      <Footer />
    </div>
  );
}

function Rating({ value }) {
  if (!value) return null;
  return (
    <span className={styles.rating} aria-label={`Seller rating ${value} out of 5`}>
      <span className={styles.stars} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star key={star} size={13} fill={star <= Math.round(value) ? 'currentColor' : 'none'} />
        ))}
      </span>
      <span>{value.toFixed(1)}</span>
    </span>
  );
}

function LoginPrompt({ productId, onClose }) {
  return (
    <div className={styles.modalBackdrop} onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="login-required-title">
      <div className={styles.loginModal} onClick={(event) => event.stopPropagation()}>
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
          <X size={17} />
        </button>
        <span className={styles.loginIcon}><LogIn size={25} /></span>
        <h2 id="login-required-title">Login Required</h2>
        <p>Please sign in with a buyer account to continue this procurement.</p>
        <div className={styles.loginActions}>
          <button type="button" onClick={onClose}>Cancel</button>
          <Link to="/login" state={{ from: { pathname: `/marketplace/${productId}` } }}>Login</Link>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  // The listing comes from the platform. It used to be looked up in the local demo catalogue,
  // so every real listing's page said "Listing Not Found".
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  // The tab and the search result carry the listing's own name once it loads.
  usePageMeta({
    title: product?.title ? `${product.title} | Dead2Deal` : 'Listing | Dead2Deal',
    description: product?.title
      ? `${product.title}${product.conditionLabel || product.condition ? `, ${product.conditionLabel || product.condition}` : ''} listed on Dead2Deal by ${product.seller?.company || product.seller?.name || 'a seller'}.`
      : 'A surplus inventory listing on Dead2Deal.',
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMissing(false);
    fetchProductById(id)
      .then((found) => {
        if (cancelled) return;
        setProduct(found ? toCardProduct(found) : null);
        setMissing(!found);
      })
      .catch((err) => {
        if (cancelled) return;
        setProduct(null);
        // A 404 means the listing is gone; anything else means we could not ask.
        setMissing(err?.status === 404);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  const seller = useMemo(() => product ? getSellerById(product.sellerId) : null, [product]);
  const { isBuyer } = useAuth();
  const { addToCart, toggleCart, isInCart, toggleWishlist, isInWishlist } = useCommerce();

  const [selectedQty, setSelectedQty] = useState(product?.moq || 1);
  const [activeTab, setActiveTab] = useState('specifications');
  const [rfqOpen, setRfqOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  useEffect(() => {
    setSelectedQty(product?.moq || 1);
    setActiveTab('specifications');
    window.scrollTo(0, 0);
  }, [id, product]);

  if (loading) {
    return (
      <div style={{ padding: '120px 24px', textAlign: 'center', color: '#6b7280' }}>
        Loading listing...
      </div>
    );
  }
  if (!product) {
    return missing ? <ProductNotFound /> : (
      <div style={{ padding: '80px 24px', maxWidth: 640, margin: '0 auto', color: '#92400e' }}>
        <h2 style={{ marginTop: 0 }}>This listing cannot load right now</h2>
        <p style={{ lineHeight: 1.6 }}>
          The platform did not answer, so nothing is shown here rather than a placeholder listing.
          Please try again in a moment.
        </p>
      </div>
    );
  }

  const inCart = isInCart(product.id);
  const inWishlist = isInWishlist(product.id);
  const evidence = product.evidenceFiles || {};
  const mediaCount = (evidence.photos || product.images?.length || 0) + (evidence.videos || 0);
  const selectedTotal = product.pricePerUnit * selectedQty;
  const lotValue = product.pricePerUnit * product.quantity;

  const requireBuyer = (action) => {
    if (!isBuyer) {
      setShowLoginPrompt(true);
      return;
    }
    action();
  };

  const handleBuyNow = () => requireBuyer(() => {
    addToCart(product, selectedQty);
    navigate('/cart');
  });

  const highlights = [
    evidence.invoiceAvailable && 'Original invoice available',
    evidence.photos > 0 && `${evidence.photos} seller-provided photos`,
    product.condition && `${product.condition} — seller-declared`,
    product.quantity && `${formatINR(product.quantity)} units available`,
    evidence.videos > 0 && `${evidence.videos} seller-provided video${evidence.videos === 1 ? '' : 's'}`,
    product.moq && `MOQ starting from ${formatINR(product.moq)} units`,
  ].filter(Boolean).slice(0, 6);

  const attributes = [
    { icon: Box, value: product.brand || product.category, label: product.brand ? 'Brand' : 'Category' },
    { icon: Tag, value: product.model || product.subcategory, label: product.model ? 'Model' : 'Type' },
    { icon: Package, value: `${formatINR(product.quantity)} units`, label: 'Available' },
    { icon: MapPin, value: product.location?.display || 'Not specified', label: 'Location' },
  ];

  const specRows = [
    ['Brand', product.brand],
    ['Model', product.model],
    ['Year of Manufacture', product.yearOfManufacture],
    ['Category', product.category],
    ['Subcategory', product.subcategory],
    ['Condition (Seller-Declared)', product.condition],
    ['Available Quantity', `${formatINR(product.quantity)} units`],
    ['Minimum Order Quantity', `${formatINR(product.moq)} units`],
    ['Price Per Unit', `₹${formatINR(product.pricePerUnit)}`],
    ['Location', product.location?.display],
    ['Listing Date', formatDate(product.listedOn)],
    ['Active Offers', Number.isFinite(product.offers) ? product.offers : null],
  ].filter(([, value]) => value !== undefined && value !== null && value !== '');

  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />

      <main className={styles.main}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link to="/">Home</Link><ChevronRight size={14} />
          <Link to="/marketplace">Marketplace</Link><ChevronRight size={14} />
          <Link to={`/marketplace?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
          {product.subcategory && <><ChevronRight size={14} /><span>{product.subcategory}</span></>}
          <ChevronRight size={14} /><strong>{product.title}</strong>
        </nav>

        <div className={styles.productLayout}>
          <section className={styles.galleryColumn} aria-label="Product gallery">
            <ImageGallery
              images={product.images}
              hasVideo={evidence.videos > 0}
              productTitle={product.title}
              condition={product.condition}
              wishlisted={inWishlist}
              onWishlistToggle={() => requireBuyer(() => toggleWishlist(product))}
            />
          </section>

          <section className={styles.productInfo}>
            <div className={styles.badges}>
              {seller?.verified && <span className={styles.verifiedBadge}><BadgeCheck size={15} /> Verified Seller</span>}
              {product.featured && <span className={styles.featuredBadge}>Featured</span>}
            </div>
            <h1>{product.title}</h1>
            <div className={styles.categoryLine}>
              <Link to={`/marketplace?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
              {product.subcategory && <><ChevronRight size={15} /><span>{product.subcategory}</span></>}
            </div>
            <p className={styles.description}>{product.description}</p>

            <div className={styles.attributeGrid}>
              {attributes.map(({ icon: Icon, value, label }) => (
                <div className={styles.attribute} key={label}>
                  <span><Icon size={19} /></span>
                  <strong title={String(value)}>{value}</strong>
                  <small>{label}</small>
                </div>
              ))}
            </div>

            <div className={styles.highlightsCard}>
              <h2>Key Highlights</h2>
              <div className={styles.highlightGrid}>
                {highlights.map((highlight) => (
                  <div key={highlight}><CircleCheck size={17} /><span>{highlight}</span></div>
                ))}
              </div>
            </div>
          </section>

          <aside className={styles.sidebar}>
            <section className={`${styles.sideCard} ${styles.procurementCard}`}>
              <span className={styles.eyebrow}>Price</span>
              <div className={styles.unitPrice}>₹{formatINR(product.pricePerUnit)} <small>per unit</small></div>
              <div className={styles.lotValue}>
                <span>Total Estimated Lot Value ({formatINR(product.quantity)} units)</span>
                <strong>₹{formatINR(lotValue)}</strong>
              </div>

              <div className={styles.quantityRow}>
                <label>Quantity (Units)</label>
                <div className={styles.stepper}>
                  <button type="button" onClick={() => setSelectedQty((qty) => Math.max(product.moq || 1, qty - 1))} disabled={selectedQty <= (product.moq || 1)} aria-label="Decrease quantity"><Minus size={15} /></button>
                  <output>{formatINR(selectedQty)}</output>
                  <button type="button" onClick={() => setSelectedQty((qty) => Math.min(product.quantity, qty + 1))} disabled={selectedQty >= product.quantity} aria-label="Increase quantity"><Plus size={15} /></button>
                </div>
              </div>
              <p className={styles.moqText}>Minimum Order Quantity: {formatINR(product.moq || 1)} units</p>

              <button type="button" className={styles.buyButton} onClick={handleBuyNow} id="buy-now-primary-btn">
                <Zap size={18} fill="currentColor" />
                <span>Buy Now (₹{formatINR(selectedTotal)})<small>{formatINR(selectedQty)} Units</small></span>
              </button>
              <button type="button" className={`${styles.cartButton} ${inCart ? styles.activeButton : ''}`} onClick={() => requireBuyer(() => toggleCart(product, selectedQty))} id="add-to-cart-btn">
                {inCart ? <Check size={18} /> : <ShoppingCart size={18} />}
                {inCart ? 'Remove from Cart' : 'Add to Cart'}
              </button>
              <div className={styles.secondaryActions}>
                <button type="button" onClick={() => setRfqOpen(true)} id="send-rfq-primary-btn"><FileText size={17} /> Send RFQ</button>
                <button type="button" onClick={() => setOfferOpen(true)} id="make-offer-primary-btn"><Tag size={17} /> Make an Offer</button>
              </div>
            </section>

            {seller && (
              <section className={styles.sideCard}>
                <h2>Seller Information</h2>
                <div className={styles.sellerHeader}>
                  <span className={styles.sellerAvatar} style={{ background: seller.logoColor }}>{seller.logoInitials}</span>
                  <div>
                    <strong>{seller.companyName}</strong>
                    {seller.verified && <span className={styles.sellerVerified}><BadgeCheck size={13} /> Verified Business</span>}
                    <Rating value={seller.rating} />
                  </div>
                </div>
                <p className={styles.sellerLocation}><MapPin size={14} /> {seller.location?.display || product.location?.display}</p>
                <div className={styles.sellerActions}>
                  <Link to={`/sellers/${product.sellerId}`}><UserRound size={15} /> View Profile</Link>
                </div>
              </section>
            )}

            <section className={styles.sideCard}>
              <h2>Trust &amp; Transparency</h2>
              <div className={styles.trustList}>
                {seller?.verified && <div><span><ShieldCheck size={18} /></span><p><strong>KYC Verified</strong><small>Business identity verified on Dead2Deal</small></p></div>}
                {evidence.invoiceAvailable && <div><span><FileCheck2 size={18} /></span><p><strong>Invoice Available</strong><small>Seller-provided purchase documentation</small></p></div>}
                {(evidence.photos > 0 || evidence.videos > 0) && <div><span><Package size={18} /></span><p><strong>Seller-Supported</strong><small>{mediaCount} seller-provided media item{mediaCount === 1 ? '' : 's'}</small></p></div>}
              </div>
              <p className={styles.disclaimer}>Product condition is seller-declared. Buyers should review the supplied evidence before purchasing.</p>
            </section>
          </aside>
        </div>

        <section className={styles.detailsSection}>
          <div className={styles.tabs} role="tablist" aria-label="Product information">
            {TABS.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={activeTab === key} className={activeTab === key ? styles.activeTab : ''} onClick={() => setActiveTab(key)}>
                {label}{key === 'media' && mediaCount > 0 ? ` (${mediaCount})` : ''}
              </button>
            ))}
          </div>
          <div className={styles.tabPanel} role="tabpanel">
            {activeTab === 'specifications' && (
              <div>
                <h2>Product Specifications</h2>
                <dl className={styles.specGrid}>
                  {specRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
              </div>
            )}
            {activeTab === 'media' && (
              <div>
                <h2>Photos &amp; Videos</h2>
                <div className={styles.mediaSummary}>
                  {evidence.photos > 0 && <span><Package size={18} /> {evidence.photos} seller-provided photo{evidence.photos === 1 ? '' : 's'}</span>}
                  {evidence.videos > 0 && <span><FileText size={18} /> {evidence.videos} seller-provided video{evidence.videos === 1 ? '' : 's'}</span>}
                  {!mediaCount && <p>No seller-provided media is listed for this product.</p>}
                </div>
              </div>
            )}
            {activeTab === 'seller' && seller && (
              <div>
                <h2>{seller.companyName}</h2>
                <p className={styles.tabDescription}>{seller.description}</p>
                <dl className={styles.sellerFacts}>
                  <div><dt>Business Type</dt><dd>{seller.businessType}</dd></div>
                  <div><dt>Location</dt><dd>{seller.location?.display}</dd></div>
                  <div><dt>Active Listings</dt><dd>{seller.totalListings}</dd></div>
                  <div><dt>Response Rate</dt><dd>{seller.responseRate}</dd></div>
                </dl>
              </div>
            )}
            {activeTab === 'shipping' && (
              <div>
                <h2>Shipping &amp; Delivery</h2>
                <p className={styles.tabDescription}>Inventory location: <strong>{product.location?.display}</strong>. Delivery terms are not specified for this listing; confirm logistics and dispatch details with the seller through an RFQ.</p>
              </div>
            )}
            {activeTab === 'reviews' && (
              <div>
                <h2>Reviews</h2>
                {seller?.rating ? <p className={styles.tabDescription}>Seller rating: <strong>{seller.rating.toFixed(1)} out of 5</strong>. Individual review details are not available for this listing.</p> : <p className={styles.tabDescription}>No seller rating is available.</p>}
              </div>
            )}
          </div>
        </section>
      </main>

      <div className={styles.mobileBar}>
        <div><strong>₹{formatINR(product.pricePerUnit)}</strong><small>/ unit</small></div>
        <button type="button" onClick={() => setRfqOpen(true)}>Send RFQ</button>
        <button type="button" onClick={handleBuyNow}>Buy Now</button>
      </div>

      <Footer />
      <RFQModal isOpen={rfqOpen} onClose={() => setRfqOpen(false)} product={product} />
      <OfferModal isOpen={offerOpen} onClose={() => setOfferOpen(false)} product={product} />
      {showLoginPrompt && <LoginPrompt productId={product.id} onClose={() => setShowLoginPrompt(false)} />}
    </div>
  );
}
