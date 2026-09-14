import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight, ShieldCheck, MapPin, Package, Calendar, Tag,
  FileText, Camera, Video, Receipt, FolderOpen,
  TrendingUp, TrendingDown, Minus, BarChart2,
  Bookmark, BookmarkCheck, Share2, CheckCircle,
  AlertCircle, Copy, ExternalLink, ArrowLeft,
  Users, Layers, DollarSign, Activity,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ImageGallery from '../../components/ui/ImageGallery';
import ConditionBadge from '../../components/ui/ConditionBadge';
import ProductCard from '../../components/ui/ProductCard';
import RFQModal from '../../components/ui/RFQModal';
import OfferModal from '../../components/ui/OfferModal';
import { getProductById, products, sortProducts } from '../../data/products';
import { getSellerById, formatMemberSince } from '../../data/sellers';
import styles from './ProductDetailPage.module.css';

/* ── Helpers ──────────────────────────────────────────────── */
const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Derive demand level display from marketIntelligence
const demandMeta = {
  'Very High': { label: 'Very High', color: 'var(--color-emerald-600)', bg: 'var(--color-emerald-50)', icon: 'up', bars: 4 },
  'High':      { label: 'High',      color: '#059669',                  bg: '#ecfdf5',               icon: 'up', bars: 3 },
  'Moderate':  { label: 'Moderate',  color: '#d97706',                  bg: '#fffbeb',               icon: 'mid', bars: 2 },
  'Low':       { label: 'Low',       color: '#dc2626',                  bg: '#fef2f2',               icon: 'down', bars: 1 },
};

// Derive dead stock risk from demand
const getRiskLevel = (demand) => {
  const map = { 'Very High': 'Low', 'High': 'Low', 'Moderate': 'Medium', 'Low': 'High' };
  return map[demand] || 'Medium';
};

const riskColor = { Low: 'var(--color-emerald-600)', Medium: '#d97706', High: '#dc2626' };
const riskBg   = { Low: '#ecfdf5', Medium: '#fffbeb', High: '#fef2f2' };

// Derive recovery opportunity from demand
const getRecoveryOpp = (demand) => {
  const map = { 'Very High': 'Excellent', 'High': 'Good', 'Moderate': 'Fair', 'Low': 'Limited' };
  return map[demand] || 'Fair';
};

const recoveryColor = { Excellent: 'var(--color-emerald-600)', Good: '#059669', Fair: '#d97706', Limited: '#dc2626' };

// Demand trend label — derive from listing freshness
const getDemandTrend = (listedOn, demand) => {
  const daysAgo = Math.floor((Date.now() - new Date(listedOn)) / 86400000);
  if (demand === 'Very High' || demand === 'High') return daysAgo < 30 ? 'Increasing' : 'Stable';
  return daysAgo < 30 ? 'Stable' : 'Declining';
};

/* ── Sub-components ───────────────────────────────────────── */

// Demand bar indicator
function DemandBars({ bars }) {
  return (
    <span className={styles.demandBars}>
      {[1,2,3,4].map(i => (
        <span key={i} className={`${styles.bar} ${i <= bars ? styles.barFilled : styles.barEmpty}`} />
      ))}
    </span>
  );
}

// Trend icon
function TrendIcon({ trend }) {
  if (trend === 'Increasing') return <TrendingUp size={14} style={{ color: 'var(--color-emerald-600)' }} />;
  if (trend === 'Declining') return <TrendingDown size={14} style={{ color: '#dc2626' }} />;
  return <Minus size={14} style={{ color: '#d97706' }} />;
}

// Star rating display
function StarRating({ value }) {
  return (
    <span className={styles.stars} aria-label={`Rating: ${value} out of 5`}>
      {[1,2,3,4,5].map(i => (
        <span key={i} className={i <= Math.round(value) ? styles.starFilled : styles.starEmpty}>
          ★
        </span>
      ))}
      <span className={styles.ratingValue}>{value.toFixed(1)}</span>
    </span>
  );
}

// "Why Buy This?" bullet points derived from product data
function WhyBuyList({ product, seller }) {
  const points = [];
  if (product.condition === 'New / Unused') points.push('Product is in original, unused condition');
  if (product.condition === 'Refurbished') points.push('Professionally refurbished — ready for immediate use');
  if (seller?.verified) points.push('Verified business identity (KYC verified on Dead2Deal)');
  if (product.evidenceFiles?.invoiceAvailable) points.push('Original invoice / purchase documentation available');
  if ((product.evidenceFiles?.photos || 0) > 0) points.push(`${product.evidenceFiles.photos} supporting photos provided by seller`);
  if (product.marketIntelligence?.demand === 'High' || product.marketIntelligence?.demand === 'Very High')
    points.push('High market demand — act quickly to secure inventory');
  if (product.moq) points.push(`Flexible MOQ starting from ${product.moq} units`);

  return (
    <ul className={styles.whyList}>
      {points.map((p, i) => (
        <li key={i} className={styles.whyItem}>
          <CheckCircle size={14} className={styles.whyIcon} />
          {p}
        </li>
      ))}
    </ul>
  );
}

/* ── Not Found ───────────────────────────────────────────── */
function ProductNotFound() {
  const navigate = useNavigate();
  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />
      <div className={styles.notFound}>
        <div className={styles.notFoundIcon}>📦</div>
        <h1 className={styles.notFoundTitle}>Listing Not Found</h1>
        <p className={styles.notFoundDesc}>
          This listing may have been removed, expired, or the ID is incorrect.
        </p>
        <button className={styles.notFoundBtn} onClick={() => navigate('/marketplace')} type="button">
          <ArrowLeft size={16} /> Back to Marketplace
        </button>
      </div>
      <Footer />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN PRODUCT DETAIL PAGE
══════════════════════════════════════════════════════════ */
export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const product = useMemo(() => getProductById(id), [id]);
  const seller  = useMemo(() => product ? getSellerById(product.sellerId) : null, [product]);

  // Related products — same category, excluding current
  const related = useMemo(() => {
    if (!product) return [];
    return sortProducts(
      products.filter(p => p.category === product.category && p.id !== product.id && p.status === 'Live'),
      'relevance'
    ).slice(0, 4);
  }, [product]);

  // ── State ──
  const [rfqOpen,   setRfqOpen]   = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [shared,    setShared]    = useState(false);
  const [activeTab, setActiveTab] = useState('description');

  // Scroll to top on mount
  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  if (!product) return <ProductNotFound />;

  const mi     = product.marketIntelligence;
  const dm     = demandMeta[mi?.demand] || demandMeta['Moderate'];
  const risk   = getRiskLevel(mi?.demand);
  const recOpp = getRecoveryOpp(mi?.demand);
  const trend  = getDemandTrend(product.listedOn, mi?.demand);

  const totalEvidence =
    (product.evidenceFiles?.photos || 0) +
    (product.evidenceFiles?.videos || 0) +
    (product.evidenceFiles?.invoiceAvailable ? 1 : 0) +
    (product.evidenceFiles?.otherDocuments ? 1 : 0);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setShared(true);
    setTimeout(() => setShared(false), 2500);
  };

  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />

      {/* ═══════════════════════════════════════
          BREADCRUMB + PAGE ACTIONS
      ═══════════════════════════════════════ */}
      <div className={styles.topBar}>
        <div className={styles.topBarInner}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link to="/" className={styles.bcLink}>Home</Link>
            <ChevronRight size={13} className={styles.bcSep} aria-hidden="true" />
            <Link to="/marketplace" className={styles.bcLink}>Marketplace</Link>
            <ChevronRight size={13} className={styles.bcSep} aria-hidden="true" />
            <span className={styles.bcLink}>{product.category}</span>
            <ChevronRight size={13} className={styles.bcSep} aria-hidden="true" />
            <span className={styles.bcCurrent}>{product.title}</span>
          </nav>

          <div className={styles.pageActions}>
            <button
              className={`${styles.actionBtn} ${saved ? styles.actionBtnActive : ''}`}
              onClick={() => setSaved(s => !s)}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from saved' : 'Save listing'}
              id="save-listing-btn"
              type="button"
            >
              {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              className={`${styles.actionBtn} ${shared ? styles.actionBtnSuccess : ''}`}
              onClick={handleShare}
              aria-label="Copy link to share"
              id="share-listing-btn"
              type="button"
            >
              {shared ? <CheckCircle size={15} /> : <Share2 size={15} />}
              {shared ? 'Copied!' : 'Share'}
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════
          MAIN 3-COLUMN GRID
      ═══════════════════════════════════════ */}
      <div className={styles.mainContainer}>
        <div className={styles.mainGrid}>

          {/* ── Column 1: Image Gallery ── */}
          <div className={styles.galleryCol}>
            <ImageGallery
              images={product.images}
              hasVideo={product.evidenceFiles?.videos > 0}
              productTitle={product.title}
            />
          </div>

          {/* ── Column 2: Product Info & CTAs ── */}
          <div className={styles.infoCol}>
            {/* Status badges */}
            <div className={styles.infoBadges}>
              {seller?.verified && (
                <span className={styles.verifiedBadge}>
                  <ShieldCheck size={12} strokeWidth={2.5} /> Verified Seller
                </span>
              )}
              {product.featured && (
                <span className={styles.featuredBadge}>Featured</span>
              )}
              <span className={`${styles.statusBadge} ${product.status === 'Live' ? styles.statusLive : ''}`}>
                {product.status}
              </span>
            </div>

            {/* Title */}
            <h1 className={styles.productTitle}>{product.title}</h1>

            {/* Category + Subcategory */}
            <p className={styles.productMeta}>
              <Link to={`/marketplace?category=${encodeURIComponent(product.category)}`} className={styles.categoryLink}>
                {product.category}
              </Link>
              {product.subcategory && (
                <><span className={styles.metaSep}>›</span>{product.subcategory}</>
              )}
            </p>

            {/* Short description */}
            <p className={styles.shortDesc}>{product.description}</p>

            {/* ── Seller Info Card ── */}
            <div className={styles.sellerCard}>
              <div
                className={styles.sellerAvatar}
                style={{ background: seller?.logoColor || 'var(--color-emerald-600)' }}
                aria-hidden="true"
              >
                {seller?.logoInitials || '??'}
              </div>
              <div className={styles.sellerInfo}>
                <div className={styles.sellerTop}>
                  <span className={styles.sellerName}>{seller?.companyName || 'Unknown Seller'}</span>
                  {seller?.verified && (
                    <span className={styles.sellerVerified}>
                      <ShieldCheck size={11} /> Verified
                    </span>
                  )}
                </div>
                <span className={styles.sellerMeta}>
                  {seller?.businessType} &nbsp;·&nbsp;
                  <MapPin size={11} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                  {seller?.location?.display || product.location?.display}
                </span>
                {seller?.rating && <StarRating value={seller.rating} />}
              </div>
              <Link
                to={`/marketplace?seller=${product.sellerId}`}
                className={styles.viewSellerBtn}
                id="view-seller-btn"
              >
                View Profile
                <ExternalLink size={12} />
              </Link>
            </div>

            {/* ── Price Block ── */}
            <div className={styles.priceBlock}>
              <div className={styles.priceMain}>
                <span className={styles.priceLabel}>Price</span>
                <span className={styles.priceValue}>₹{formatINR(product.pricePerUnit)}</span>
                <span className={styles.priceUnit}>per unit</span>
              </div>
              <div className={styles.priceSubs}>
                <div className={styles.priceSub}>
                  <Package size={13} />
                  <span>Available: <strong>{product.quantity.toLocaleString('en-IN')} units</strong></span>
                </div>
                <div className={styles.priceSub}>
                  <Layers size={13} />
                  <span>MOQ: <strong>{product.moq} units</strong></span>
                </div>
                <div className={styles.priceSub}>
                  <MapPin size={13} />
                  <span>Location: <strong>{product.location?.display}</strong></span>
                </div>
                <div className={styles.priceSub}>
                  <Calendar size={13} />
                  <span>Listed: <strong>{formatDate(product.listedOn)}</strong></span>
                </div>
              </div>
            </div>

            {/* ── CTA Buttons ── */}
            <div className={styles.ctaRow}>
              <button
                className={styles.btnRFQ}
                onClick={() => setRfqOpen(true)}
                id="send-rfq-primary-btn"
                type="button"
              >
                <FileText size={16} />
                Send RFQ
              </button>
              <button
                className={styles.btnOffer}
                onClick={() => setOfferOpen(true)}
                id="make-offer-primary-btn"
                type="button"
              >
                <Tag size={16} />
                Make an Offer
              </button>
            </div>
            <div style={{ marginTop: '0.625rem', textAlign: 'center' }}>
              <Link
                to={`/offers/rfq/new/${product.id}`}
                style={{ fontSize: '0.8125rem', color: '#059669', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                id="open-full-rfq-page-link"
              >
                Or open dedicated full-page RFQ form ↗
              </Link>
            </div>

            {/* ── Why Buy This? ── */}
            <div className={styles.whyBuySection}>
              <h3 className={styles.sectionHeading}>Why Buy This?</h3>
              <WhyBuyList product={product} seller={seller} />
            </div>
          </div>

          {/* ── Column 3: Right Panel ── */}
          <div className={styles.rightPanel}>

            {/* ── Seller-Declared Condition ── */}
            <section className={styles.panel} aria-labelledby="condition-heading">
              <h3 id="condition-heading" className={styles.panelTitle}>Seller-Declared Condition</h3>
              <ConditionBadge condition={product.condition} size="lg" showLabel={false} />
              <p className={styles.conditionNote}>{product.conditionNote}</p>
              <div className={styles.conditionDisclaimer}>
                <AlertCircle size={11} className={styles.disclaimerIcon} />
                Condition declared by seller and supported by uploaded evidence. Dead2Deal does not physically inspect inventory.
              </div>
            </section>

            {/* ── Evidence Files ── */}
            <section className={styles.panel} aria-labelledby="evidence-heading">
              <h3 id="evidence-heading" className={styles.panelTitle}>Seller-Provided Evidence</h3>
              <p className={styles.evidenceNote}>
                {totalEvidence} document{totalEvidence !== 1 ? 's' : ''} available for buyer review
              </p>
              <div className={styles.evidenceGrid}>
                {product.evidenceFiles?.photos > 0 && (
                  <div className={styles.evidenceItem} role="listitem">
                    <Camera size={18} className={styles.evidenceIcon} aria-hidden="true" />
                    <span className={styles.evidenceCount}>{product.evidenceFiles.photos}</span>
                    <span className={styles.evidenceLabel}>Photos</span>
                  </div>
                )}
                {product.evidenceFiles?.videos > 0 && (
                  <div className={styles.evidenceItem} role="listitem">
                    <Video size={18} className={styles.evidenceIcon} aria-hidden="true" />
                    <span className={styles.evidenceCount}>{product.evidenceFiles.videos}</span>
                    <span className={styles.evidenceLabel}>Videos</span>
                  </div>
                )}
                {product.evidenceFiles?.invoiceAvailable && (
                  <div className={styles.evidenceItem} role="listitem">
                    <Receipt size={18} className={styles.evidenceIcon} aria-hidden="true" />
                    <span className={styles.evidenceCount}>✓</span>
                    <span className={styles.evidenceLabel}>Invoice</span>
                  </div>
                )}
                {product.evidenceFiles?.otherDocuments && (
                  <div className={styles.evidenceItem} role="listitem">
                    <FolderOpen size={18} className={styles.evidenceIcon} aria-hidden="true" />
                    <span className={styles.evidenceCount}>✓</span>
                    <span className={styles.evidenceLabel}>Other Docs</span>
                  </div>
                )}
              </div>
              <button className={styles.evidenceBtn} type="button" id="request-evidence-btn">
                Request Evidence Access
              </button>
            </section>

            {/* ── Key Details ── */}
            <section className={styles.panel} aria-labelledby="key-details-heading">
              <h3 id="key-details-heading" className={styles.panelTitle}>Key Details</h3>
              <dl className={styles.detailsList}>
                <div className={styles.detailRow}>
                  <dt>Quantity</dt>
                  <dd>{product.quantity.toLocaleString('en-IN')} units</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>MOQ</dt>
                  <dd>{product.moq} units</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Location</dt>
                  <dd>{product.location?.display}</dd>
                </div>
                {product.brand && (
                  <div className={styles.detailRow}>
                    <dt>Brand</dt>
                    <dd>{product.brand}</dd>
                  </div>
                )}
                {product.model && (
                  <div className={styles.detailRow}>
                    <dt>Model</dt>
                    <dd>{product.model}</dd>
                  </div>
                )}
                {product.yearOfManufacture && (
                  <div className={styles.detailRow}>
                    <dt>Year</dt>
                    <dd>{product.yearOfManufacture}</dd>
                  </div>
                )}
                <div className={styles.detailRow}>
                  <dt>Category</dt>
                  <dd>{product.category}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Listed On</dt>
                  <dd>{formatDate(product.listedOn)}</dd>
                </div>
                {product.offers > 0 && (
                  <div className={styles.detailRow}>
                    <dt>Offers</dt>
                    <dd>{product.offers} active</dd>
                  </div>
                )}
              </dl>
            </section>

            {/* ── Market Intelligence ── */}
            <section className={`${styles.panel} ${styles.intelligencePanel}`} aria-labelledby="intelligence-heading">
              <div className={styles.intelligenceHeader}>
                <Activity size={16} className={styles.intelligenceIcon} />
                <h3 id="intelligence-heading" className={styles.panelTitleWhite}>
                  Inventory Intelligence
                </h3>
              </div>
              <p className={styles.intelligenceSubtitle}>
                Decision support powered by Dead2Deal Inventory Engine.
                Not a real-time market feed.
              </p>

              {/* Demand Card */}
              <div className={styles.intelCard}>
                <div className={styles.intelCardTop}>
                  <span className={styles.intelLabel}>
                    <BarChart2 size={13} /> Market Demand
                  </span>
                  <span
                    className={styles.intelBadge}
                    style={{ background: dm.bg, color: dm.color }}
                  >
                    <DemandBars bars={dm.bars} />
                    {dm.label}
                  </span>
                </div>
                <div className={styles.intelMeta}>
                  <span>Trend: </span>
                  <TrendIcon trend={trend} />
                  <strong style={{ marginLeft: 4 }}>{trend}</strong>
                </div>
              </div>

              {/* Price Range Card */}
              {mi?.marketPriceRange && (
                <div className={styles.intelCard}>
                  <span className={styles.intelLabel}>
                    <DollarSign size={13} /> Recommended Price
                  </span>
                  <p className={styles.intelValue}>
                    ₹{formatINR(mi.marketPriceRange.min)} – ₹{formatINR(mi.marketPriceRange.max)}
                  </p>
                  <p className={styles.intelExplain}>
                    Based on comparable inventory, market demand signals and active buyer enquiries.
                  </p>
                </div>
              )}

              {/* Buyer Segments */}
              {mi?.potentialBuyerSegments && (
                <div className={styles.intelCard}>
                  <span className={styles.intelLabel}>
                    <Users size={13} /> Potential Buyer Segments
                  </span>
                  <div className={styles.segmentTags}>
                    {mi.potentialBuyerSegments.map(s => (
                      <span key={s} className={styles.segmentTag}>{s}</span>
                    ))}
                  </div>
                  <p className={styles.intelExplain}>
                    Strong demand detected among these buyer types based on inventory type and quantity.
                  </p>
                </div>
              )}

              {/* Lot Size */}
              {mi?.recommendedLotSize && (
                <div className={styles.intelCard}>
                  <span className={styles.intelLabel}>
                    <Package size={13} /> Recommended Lot Size
                  </span>
                  <p className={styles.intelValue}>
                    {mi.recommendedLotSize.min}–{mi.recommendedLotSize.max} units
                  </p>
                  <p className={styles.intelExplain}>
                    Smaller bulk lots may increase the number of potential buyers and speed of recovery.
                  </p>
                </div>
              )}

              {/* Sales Channels */}
              {mi?.bestSalesChannels && (
                <div className={styles.intelCard}>
                  <span className={styles.intelLabel}>
                    <ExternalLink size={13} /> Best Sales Channels
                  </span>
                  <div className={styles.segmentTags}>
                    {mi.bestSalesChannels.map(c => (
                      <span key={c} className={`${styles.segmentTag} ${styles.channelTag}`}>{c}</span>
                    ))}
                  </div>
                  <p className={styles.intelExplain}>
                    Suitable for bulk business buyers based on current demand signals for this category.
                  </p>
                </div>
              )}

              {/* Risk + Recovery */}
              <div className={styles.riskRow}>
                <div className={styles.riskCard}>
                  <span className={styles.riskLabel}>Dead Stock Risk</span>
                  <span
                    className={styles.riskBadge}
                    style={{ background: riskBg[risk], color: riskColor[risk] }}
                  >
                    {risk}
                  </span>
                </div>
                <div className={styles.riskCard}>
                  <span className={styles.riskLabel}>Recovery Opportunity</span>
                  <span
                    className={styles.riskBadge}
                    style={{ background: recoveryColor[recOpp] + '18', color: recoveryColor[recOpp] }}
                  >
                    {recOpp}
                  </span>
                </div>
              </div>
            </section>

            {/* ── Seller Summary Card ── */}
            {seller && (
              <section className={styles.panel} aria-labelledby="seller-summary-heading">
                <h3 id="seller-summary-heading" className={styles.panelTitle}>About the Seller</h3>
                <div className={styles.sellerSummaryHead}>
                  <div
                    className={styles.sellerSummaryAvatar}
                    style={{ background: seller.logoColor }}
                    aria-hidden="true"
                  >
                    {seller.logoInitials}
                  </div>
                  <div>
                    <p className={styles.sellerSummaryName}>{seller.companyName}</p>
                    {seller.verified && (
                      <span className={styles.sellerSummaryVerified}>
                        <ShieldCheck size={11} /> Verified Business · KYC
                      </span>
                    )}
                  </div>
                </div>
                <p className={styles.sellerSummaryDesc}>{seller.description}</p>
                <dl className={styles.sellerStats}>
                  <div className={styles.sellerStatItem}>
                    <dt>Member Since</dt>
                    <dd>{formatMemberSince(seller.memberSince)}</dd>
                  </div>
                  <div className={styles.sellerStatItem}>
                    <dt>Active Listings</dt>
                    <dd>{seller.totalListings}</dd>
                  </div>
                  {seller.responseRate && (
                    <div className={styles.sellerStatItem}>
                      <dt>Response Rate</dt>
                      <dd>{seller.responseRate}</dd>
                    </div>
                  )}
                  {seller.avgResponseTime && (
                    <div className={styles.sellerStatItem}>
                      <dt>Avg Response</dt>
                      <dd>{seller.avgResponseTime}</dd>
                    </div>
                  )}
                </dl>
              </section>
            )}
          </div>
        </div>

        {/* ═════════════════════════════════════════
            PRODUCT DESCRIPTION & SPECS (full width)
        ═════════════════════════════════════════ */}
        <div className={styles.fullWidthSection}>
          {/* Tabs */}
          <div className={styles.tabs} role="tablist" aria-label="Product information">
            {['description', 'specifications', 'trust'].map(tab => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(tab)}
                type="button"
                id={`tab-${tab}`}
              >
                {tab === 'description' && 'Product Description'}
                {tab === 'specifications' && 'Specifications'}
                {tab === 'trust' && 'Trust & Transparency'}
              </button>
            ))}
          </div>

          {/* Tab Panels */}
          <div className={styles.tabContent} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
            {activeTab === 'description' && (
              <div className={styles.descriptionTab}>
                <p className={styles.descFull}>{product.description}</p>
                <p className={styles.descFull}>
                  This listing is available for immediate B2B purchase. Buyer to arrange inspection
                  and logistics. Seller can provide additional documentation upon request via RFQ.
                </p>
                <div className={styles.descHighlights}>
                  <div className={styles.descHighlight}>
                    <span className={styles.descHighlightTitle}>Category</span>
                    <span>{product.category} › {product.subcategory}</span>
                  </div>
                  {product.brand && (
                    <div className={styles.descHighlight}>
                      <span className={styles.descHighlightTitle}>Brand</span>
                      <span>{product.brand}</span>
                    </div>
                  )}
                  <div className={styles.descHighlight}>
                    <span className={styles.descHighlightTitle}>Condition</span>
                    <span>Seller-Declared — {product.condition}</span>
                  </div>
                  <div className={styles.descHighlight}>
                    <span className={styles.descHighlightTitle}>Location</span>
                    <span>{product.location?.display}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'specifications' && (
              <div className={styles.specsTab}>
                <table className={styles.specsTable}>
                  <tbody>
                    {product.brand && (
                      <tr>
                        <td className={styles.specKey}>Brand</td>
                        <td className={styles.specVal}>{product.brand}</td>
                      </tr>
                    )}
                    {product.model && (
                      <tr>
                        <td className={styles.specKey}>Model</td>
                        <td className={styles.specVal}>{product.model}</td>
                      </tr>
                    )}
                    {product.yearOfManufacture && (
                      <tr>
                        <td className={styles.specKey}>Year of Manufacture</td>
                        <td className={styles.specVal}>{product.yearOfManufacture}</td>
                      </tr>
                    )}
                    <tr>
                      <td className={styles.specKey}>Category</td>
                      <td className={styles.specVal}>{product.category}</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Subcategory</td>
                      <td className={styles.specVal}>{product.subcategory}</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Available Quantity</td>
                      <td className={styles.specVal}>{product.quantity.toLocaleString('en-IN')} units</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Minimum Order Quantity</td>
                      <td className={styles.specVal}>{product.moq} units</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Price Per Unit</td>
                      <td className={styles.specVal}>₹{formatINR(product.pricePerUnit)}</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Condition (Seller-Declared)</td>
                      <td className={styles.specVal}>{product.condition}</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Location</td>
                      <td className={styles.specVal}>{product.location?.display}</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Listing Date</td>
                      <td className={styles.specVal}>{formatDate(product.listedOn)}</td>
                    </tr>
                    <tr>
                      <td className={styles.specKey}>Evidence Available</td>
                      <td className={styles.specVal}>{totalEvidence} documents</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'trust' && (
              <div className={styles.trustTab}>
                <div className={styles.trustGrid}>
                  <div className={styles.trustCard}>
                    <ShieldCheck size={24} className={styles.trustCardIcon} aria-hidden="true" />
                    <h4 className={styles.trustCardTitle}>Seller-Declared Condition</h4>
                    <p className={styles.trustCardDesc}>
                      Product condition is declared by the seller and supported by uploaded photos,
                      videos and documents. Dead2Deal does not physically inspect inventory.
                      Buyers are encouraged to request and review evidence before purchasing.
                    </p>
                  </div>
                  <div className={styles.trustCard}>
                    <FileText size={24} className={styles.trustCardIcon} aria-hidden="true" />
                    <h4 className={styles.trustCardTitle}>Seller-Provided Evidence</h4>
                    <p className={styles.trustCardDesc}>
                      Sellers are required to upload supporting evidence including photos, invoices,
                      and other documents. Buyers can request access to this evidence through the
                      platform before committing to a purchase.
                    </p>
                  </div>
                  <div className={styles.trustCard}>
                    <CheckCircle size={24} className={styles.trustCardIcon} aria-hidden="true" />
                    <h4 className={styles.trustCardTitle}>Verified Business Identity</h4>
                    <p className={styles.trustCardDesc}>
                      {seller?.verified
                        ? `${seller.companyName} has been KYC-verified by Dead2Deal. Business identity, GSTIN and contact details have been validated.`
                        : 'This seller has not yet completed KYC verification. We recommend additional due diligence before purchasing.'}
                    </p>
                  </div>
                  <div className={styles.trustCard}>
                    <Activity size={24} className={styles.trustCardIcon} aria-hidden="true" />
                    <h4 className={styles.trustCardTitle}>Secure B2B Workflow</h4>
                    <p className={styles.trustCardDesc}>
                      All transactions on Dead2Deal go through a structured workflow including
                      RFQ, negotiation, and a secure payment/escrow process. Buyer and seller
                      interests are protected throughout the transaction.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ═════════════════════════════════════════
            RELATED INVENTORY
        ═════════════════════════════════════════ */}
        {related.length > 0 && (
          <div className={styles.relatedSection}>
            <div className={styles.relatedHeader}>
              <h2 className={styles.relatedTitle}>Similar Inventory</h2>
              <Link to={`/marketplace?category=${encodeURIComponent(product.category)}`} className={styles.relatedViewAll}>
                View all {product.category} <ChevronRight size={14} />
              </Link>
            </div>
            <div className={styles.relatedGrid}>
              {related.map((p, idx) => (
                <div key={p.id} className="anim-fadeInUp" style={{ animationDelay: `${idx * 60}ms` }}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Mobile Sticky CTA Bar ── */}
      <div className={styles.mobileCTABar} role="region" aria-label="Buy actions">
        <div className={styles.mobileCTAPrice}>
          <span className={styles.mobilePriceVal}>₹{formatINR(product.pricePerUnit)}</span>
          <span className={styles.mobilePriceUnit}>/unit</span>
        </div>
        <div className={styles.mobileCTABtns}>
          <button className={styles.mobileBtnRFQ} onClick={() => setRfqOpen(true)} id="mobile-rfq-btn" type="button">
            Send RFQ
          </button>
          <button className={styles.mobileBtnOffer} onClick={() => setOfferOpen(true)} id="mobile-offer-btn" type="button">
            Make Offer
          </button>
        </div>
      </div>

      <Footer />

      {/* ── Modals ── */}
      <RFQModal   isOpen={rfqOpen}   onClose={() => setRfqOpen(false)}   product={product} />
      <OfferModal isOpen={offerOpen} onClose={() => setOfferOpen(false)} product={product} />
    </div>
  );
}
