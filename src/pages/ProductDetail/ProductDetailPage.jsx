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
import { getProductById as fetchProductById } from '../../services/productService';
import { toCardProduct, fetchSellerReviews } from '../../services/marketplaceService';
import { useAuth } from '../../context/AuthContext';
import { useCommerce } from '../../context/CommerceContext';
import styles from './ProductDetailPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';
import { formatINR } from '../../utils/currency.js';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';
import { qtyLabel, unitLabel } from '../../utils/units.js';

/**
 * Units are counted, not paid for: a whole number with Indian grouping and no decimals.
 *
 * Quantities went through the money formatter, so the same 2000 units read "2,000.00 units" in
 * one place, "2000" in another and "24,000.00 units" in a third. One formatter for counts.
 */
const formatQty = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
};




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

  // The seller on the listing comes from the API with the listing. The page used to look the
  // seller up in a local demo file, so a real listing could show an invented company, an invented
  // rating and an invented response rate.
  const seller = useMemo(() => {
    if (!product) return null;
    const record = product.seller;
    if (!record) return null;
    const company = record.company || {};
    return {
      id: record.id || product.sellerId,
      companyName: company.companyName || record.name || 'Seller',
      verified: Boolean(company.isVerified),
      city: company.city || null,
      state: company.state || null,
      name: record.name || null,
      initials: String(company.companyName || record.name || 'S').slice(0, 2).toUpperCase(),
    };
  }, [product]);

  const [sellerReviews, setSellerReviews] = useState({ loading: false, summary: { count: 0, average: null }, reviews: [] });
  useEffect(() => {
    if (!product?.sellerId) return undefined;
    let cancelled = false;
    setSellerReviews((current) => ({ ...current, loading: true }));
    fetchSellerReviews(product.sellerId)
      .then((data) => { if (!cancelled) setSellerReviews({ loading: false, ...data }); })
      .catch(() => { if (!cancelled) setSellerReviews({ loading: false, summary: { count: 0, average: null }, reviews: [] }); });
    return () => { cancelled = true; };
  }, [product?.sellerId]);
  const { isBuyer } = useAuth();
  const { addToCart, toggleCart, isInCart, toggleWishlist, isInWishlist } = useCommerce();

  // The opening quantity is the MOQ, but never more than the stock on the listing: a MOQ above the
  // stock is unsellable and the buyer cannot be asked for units that are not there.
  const [selectedQty, setSelectedQty] = useState(
    Math.max(1, Math.min(product?.moq || 1, product?.quantity || 1))
  );
  const [activeTab, setActiveTab] = useState('specifications');
  const [rfqOpen, setRfqOpen] = useState(false);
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
  const galleryImages = (Array.isArray(product.images) ? product.images : [])
    .map((img) => (typeof img === 'string' ? img : img?.url || img?.secureUrl || img?.secure_url))
    .filter(Boolean);
  const mediaCount = (evidence.photos || galleryImages.length || 0) + (evidence.videos || 0);
  const selectedTotal = product.pricePerUnit * selectedQty;
  const lotValue = product.pricePerUnit * product.quantity;
  const soldOut = Number(product.quantity) <= 0;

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
    product.quantity && `${qtyLabel(product.unit, product.quantity, formatQty)} available`,
    evidence.videos > 0 && `${evidence.videos} seller-provided video${evidence.videos === 1 ? '' : 's'}`,
    product.moq && `MOQ starting from ${qtyLabel(product.unit, product.moq, formatQty)}`,
  ].filter(Boolean).slice(0, 6);

  // Only facts the listing actually carries: an attribute with no value used to render an empty
  // "Type" card, which reads as missing data the platform forgot to fill.
  const attributes = [
    { icon: Box, value: product.brand || product.category, label: product.brand ? 'Brand' : 'Category' },
    { icon: Tag, value: product.model || product.subcategory, label: product.model ? 'Model' : 'Type' },
    { icon: Package, value: qtyLabel(product.unit, product.quantity, formatQty), label: 'Available' },
    { icon: MapPin, value: product.location?.display, label: 'Location' },
  ].filter((attribute) => attribute.value);

  const specRows = [
    ['Brand', product.brand],
    ['Model', product.model],
    ['Year of Manufacture', product.yearOfManufacture],
    ['Category', product.category],
    ['Subcategory', product.subcategory],
    ['Condition (Seller-Declared)', product.condition],
    ['Available Quantity', qtyLabel(product.unit, product.quantity, formatQty)],
    ['Minimum Order Quantity', qtyLabel(product.unit, product.moq, formatQty)],
    [`Price Per ${unitLabel(product.unit, 1)}`, `₹${formatINR(product.pricePerUnit)}`],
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
              <div className={styles.unitPrice}>₹{formatINR(product.pricePerUnit)} <small>per {unitLabel(product.unit, 1)}</small></div>
              {/* The order adds goods GST at checkout; the price here is the seller's, before tax. */}
              <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6b7280' }}>Excludes GST, which is added on the order at the rate for this category.</p>
              <div className={styles.lotValue}>
                <span>Total Estimated Lot Value ({qtyLabel(product.unit, product.quantity, formatQty)})</span>
                <strong>₹{formatINR(lotValue)}</strong>
              </div>

              {!soldOut && (
              <div className={styles.quantityRow}>
                <label>Quantity ({unitLabel(product.unit, 2)})</label>
                <div className={styles.stepper}>
                  <button type="button" onClick={() => setSelectedQty((qty) => Math.max(product.moq || 1, qty - 1))} disabled={selectedQty <= (product.moq || 1)} aria-label="Decrease quantity"><Minus size={15} /></button>
                  {/* A number input, not only +/-: 22,000 units is 22,000 clicks. The display
                      also printed "2,000.00" for a whole number of units. */}
                  <input
                    type="number"
                    value={selectedQty}
                    min={product.moq || 1}
                    max={product.quantity}
                    step={product.moq || 1}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isFinite(v)) return;
                      const moq = product.moq || 1;
                      setSelectedQty(Math.min(product.quantity, Math.max(moq, Math.floor(v))));
                    }}
                    aria-label={`Quantity in ${unitLabel(product.unit, 2)}`}
                    style={{ width: 84, textAlign: 'center', padding: '6px 8px', borderRadius: 8, border: '1px solid #e2e8f0', fontWeight: 700 }}
                  />
                  <button type="button" onClick={() => setSelectedQty((qty) => Math.min(product.quantity, qty + 1))} disabled={selectedQty >= product.quantity} aria-label="Increase quantity"><Plus size={15} /></button>
                </div>
              </div>
              )}
              <p className={styles.moqText}>Minimum Order Quantity: {qtyLabel(product.unit, product.moq || 1, formatQty)}</p>

              {soldOut ? (
                <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Out of stock</p>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569' }}>
                    Nothing is available on this listing right now. Send an RFQ and the seller can
                    tell you when it is back, or offer you an alternative.
                  </p>
                </div>
              ) : (
                <>
                  {/* The label says what the button does: it puts the lot in the cart as a quote
                      request, and an order is only placed once the seller quotes and the buyer
                      accepts. "Buy Now" promised a checkout that does not exist. */}
                  <button type="button" className={styles.buyButton} onClick={handleBuyNow} id="buy-now-primary-btn">
                    <Zap size={18} fill="currentColor" />
                    <span>Request Quote (₹{formatINR(selectedTotal)} + GST)<small>{qtyLabel(product.unit, selectedQty, formatQty)}</small></span>
                  </button>
                  <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#64748b' }}>
                    Goes to your cart as a quote request. The seller confirms price, GST and freight,
                    and the order is placed after you accept their quote.
                  </p>
                  <button type="button" className={`${styles.cartButton} ${inCart ? styles.activeButton : ''}`} onClick={() => requireBuyer(() => toggleCart(product, selectedQty))} id="add-to-cart-btn">
                    {inCart ? <Check size={18} /> : <ShoppingCart size={18} />}
                    {inCart ? 'Remove from Cart' : 'Add to Cart'}
                  </button>
                </>
              )}
              <div className={styles.secondaryActions}>
                {/* One entry point, named for what it creates. "Send RFQ" and "Make an Offer" both
                    posted to /rfqs, so the same action produced two rows with the same type and
                    the page's own tabs disagreed about what had been sent. A buyer cannot create
                    an offer here: in this platform an offer is the seller's answer to a request. */}
                <button type="button" onClick={() => setRfqOpen(true)} id="send-rfq-primary-btn">
                  <FileText size={17} /> Request a quote
                </button>
              </div>
            </section>

            {seller && (
              <section className={styles.sideCard}>
                <h2>Seller Information</h2>
                <div className={styles.sellerHeader}>
                  <span className={styles.sellerAvatar}>{seller.initials}</span>
                  <div>
                    <strong>{seller.companyName}</strong>
                    {seller.verified && <span className={styles.sellerVerified}><BadgeCheck size={13} /> Verified Business</span>}
                    {sellerReviews.summary?.average ? <Rating value={sellerReviews.summary.average} /> : null}
                  </div>
                </div>
                <p className={styles.sellerLocation}><MapPin size={14} /> {[seller.city, seller.state].filter(Boolean).join(', ') || product.location?.display || 'Location not given'}</p>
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
                {/* The tab counted a photo and then showed an empty panel: the count fell back to
                    the listing's images while the panel only read the seller-evidence count. */}
                {galleryImages.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12, marginBottom: 14 }}>
                    {galleryImages.map((src, index) => (
                      <img
                        key={src + index}
                        src={src}
                        alt={`${product.title} — photo ${index + 1} of ${galleryImages.length}`}
                        loading="lazy"
                        style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10, border: '1px solid #e2e8f0' }}
                      />
                    ))}
                  </div>
                )}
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
                <p className={styles.tabDescription}>
                  The platform holds only what the seller has given it: a name, a location and
                  whether the company's details have been checked. Anything else is not shown here.
                </p>
                <dl className={styles.sellerFacts}>
                  {/* The seller record often carries no city while the listing does: the panel
                      said "Not given" next to a header that showed the inventory city. */}
                  <div><dt>Location</dt><dd>{[seller.city, seller.state].filter(Boolean).join(', ') || product.location?.display || product.locationCity || 'Not given'}</dd></div>
                  <div><dt>Verification</dt><dd>{seller.verified ? 'Company details checked by the platform' : 'Not verified yet'}</dd></div>
                  <div><dt>Reviews</dt><dd>{sellerReviews.summary?.count ? `${sellerReviews.summary.count} on completed orders` : 'None yet'}</dd></div>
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
                {sellerReviews.loading && <p className={styles.tabDescription}>Loading reviews…</p>}
                {!sellerReviews.loading && sellerReviews.summary?.count === 0 && (
                  <p className={styles.tabDescription}>
                    No reviews yet. A review can only be left by a buyer on a completed order, so
                    this seller has none on the platform so far.
                  </p>
                )}
                {!sellerReviews.loading && sellerReviews.summary?.count > 0 && (
                  <>
                    <p className={styles.tabDescription}>
                      <strong>{Number(sellerReviews.summary.average).toFixed(1)} out of 5</strong> from{' '}
                      {sellerReviews.summary.count} completed {sellerReviews.summary.count === 1 ? 'order' : 'orders'}.
                    </p>
                    <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 0', display: 'grid', gap: 10 }}>
                      {sellerReviews.reviews.slice(0, 5).map((review) => (
                        <li key={review.id} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                          <div style={{ fontSize: 13, color: '#374151', fontWeight: 600 }}>
                            {review.rating} / 5 · {new Date(review.createdAt).toLocaleDateString('en-IN')}
                          </div>
                          {review.comment && <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#475569' }}>{review.comment}</p>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <div className={styles.mobileBar}>
        <div><strong>₹{formatINR(product.pricePerUnit)}</strong><small>/ {unitLabel(product.unit, 1)}</small></div>
        <button type="button" onClick={() => setRfqOpen(true)}>Send RFQ</button>
        <button type="button" onClick={handleBuyNow}>Request Quote</button>
      </div>

      <Footer />
      <RFQModal isOpen={rfqOpen} onClose={() => setRfqOpen(false)} product={product} />
      {showLoginPrompt && <LoginPrompt productId={product.id} onClose={() => setShowLoginPrompt(false)} />}
    </div>
  );
}
