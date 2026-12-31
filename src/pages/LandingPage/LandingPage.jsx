import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPlatformStats } from '../../services/statsService';
import {
  ArrowRight, ShieldCheck, Lock, BarChart3, Truck,
  TrendingUp, Building2, Package, ChevronRight,
  MapPin, Star, Cog, Zap, Wrench, FlaskConical, Car,
  Armchair, Pill, Shirt, UtensilsCrossed, HardHat, Monitor, Boxes
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { useAuth } from '../../context/AuthContext';
import { categories } from '../../data/categories';
import { fetchMarketplaceProducts } from '../../services/marketplaceService';
import styles from './LandingPage.module.css';
import { formatINR } from '../../utils/currency.js';
import { usePageMeta } from '../../hooks/usePageMeta';

// ── Helpers ──────────────────────────────────────────────────


const conditionColorMap = {
  'New / Unused': { bg: '#ecfdf5', color: '#047857' },
  'Open Box':     { bg: '#e0f2fe', color: '#0369a1' },
  'Used':         { bg: '#fef3c7', color: '#b45309' },
  'Refurbished':  { bg: '#ede9fe', color: '#7c3aed' },
};

// ── Category Icons ──
// Emoji rendered as empty boxes on systems without an emoji font: ten of the thirteen tiles came
// out blank. These are drawn icons, so every tile looks the same everywhere.
const CATEGORY_ICONS = {
  'industrial-machinery': Cog,
  'electrical-electronics': Zap,
  'metals-raw-materials': Wrench,
  'chemicals-polymers': FlaskConical,
  'packaging-materials': Package,
  'automotive-components': Car,
  'furniture-office': Armchair,
  pharmaceuticals: Pill,
  'textiles-apparel': Shirt,
  'food-beverages': UtensilsCrossed,
  'construction-infrastructure': HardHat,
  'it-equipment': Monitor,
};

const CategoryIcon = ({ categoryId, size = 36 }) => {
  const Icon = CATEGORY_ICONS[categoryId] || Boxes;
  return <Icon size={size} strokeWidth={1.6} aria-hidden="true" />;
};

// ── Featured Product Card (mini, for landing) ────────────────
function FeaturedCard({ product, seller }) {
  const cond = conditionColorMap[product.condition] || conditionColorMap['Used'];
  return (
    <div className={styles.featuredCard}>
      <div className={styles.featuredCardImg}>
        <img
          src={product.images[0]}
          alt={product.title}
          loading="lazy"
          width={600}
          height={400}
          decoding="async"
          onError={e => { e.target.src = 'https://images.unsplash.com/photo-1565793979248-c8bb49fdca4b?w=400&q=60'; }}
        />
        {seller?.verified && (
          <span className={styles.verifiedBadge}>
            <ShieldCheck size={11} /> Verified
          </span>
        )}
      </div>
      <div className={styles.featuredCardBody}>
        <p className={styles.featuredCardTitle}>{product.title}</p>
        <p className={styles.featuredCardSeller}>{seller?.companyName}</p>
        <div className={styles.featuredCardMeta}>
          <span className={styles.condBadge} style={{ background: cond.bg, color: cond.color }}>
            {product.condition}
          </span>
          <span className={styles.featuredCardQty}>
            <Package size={12} /> {product.quantity} units
          </span>
        </div>
        <div className={styles.featuredCardFooter}>
          <span className={styles.featuredCardPrice}>
            ₹{formatINR(product.pricePerUnit)}
            <span className={styles.perUnit}>/unit</span>
          </span>
          <div className={styles.featuredCardActions}>
            <Link to={`/marketplace/${product.id}`} className={styles.btnViewDetail}>
              View Details
            </Link>
            <Link to={`/marketplace/${product.id}`} className={styles.btnRFQ}>
              Send RFQ
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Landing Page ─────────────────────────────────────────
const formatINRShort = (value) => {
  const n = Number(value) || 0;
  if (n >= 10000000) return `\u20b9${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `\u20b9${(n / 100000).toFixed(1)}L`;
  return `\u20b9${n.toLocaleString('en-IN')}`;
};

export default function LandingPage() {
  usePageMeta({
    title: 'Buy and sell surplus industrial stock | Dead2Deal',
    description: 'Dead2Deal is a marketplace for surplus and used industrial stock: buyers request quotes, sellers list stock, and payment is held until delivery is confirmed.',
  });
  const { isBuyer, isSeller } = useAuth();
  const [platformStats, setPlatformStats] = useState(null);

  // Real counts from the API. Nothing is shown until the API answers, and nothing is
  // shown at all for a figure the platform cannot actually count.
  useEffect(() => {
    let mounted = true;
    getPlatformStats().then((data) => {
      if (mounted) setPlatformStats(data);
    });
    return () => { mounted = false; };
  }, []);

  const heroStats = React.useMemo(() => {
    if (!platformStats) return [];
    const tiles = [];
    if (platformStats.inventoryValueListed > 0) tiles.push({ icon: TrendingUp, tint: { background: 'rgba(5,150,105,0.15)', color: 'var(--color-emerald-400)' }, value: formatINRShort(platformStats.inventoryValueListed), label: 'Inventory Value Listed' });
    if (platformStats.verifiedBusinesses > 0) tiles.push({ icon: Building2, tint: { background: 'rgba(59,99,168,0.15)', color: '#6ea8fe' }, value: platformStats.verifiedBusinesses.toLocaleString('en-IN'), label: 'KYC-verified businesses' });
    if (platformStats.activeListings > 0) tiles.push({ icon: Package, tint: { background: 'rgba(124,58,237,0.15)', color: '#c084fc' }, value: platformStats.activeListings.toLocaleString('en-IN'), label: 'Live Listings' });
    if (platformStats.completedDeals > 0) tiles.push({ icon: Star, tint: { background: 'rgba(217,119,6,0.15)', color: '#fbbf24' }, value: platformStats.completedDeals.toLocaleString('en-IN'), label: 'Deals Completed' });
    return tiles;
  }, [platformStats]);

  const statsItems = React.useMemo(() => {
    if (!platformStats) return [];
    const items = [];
    if (platformStats.verifiedBusinesses > 0) {
      items.push({ value: platformStats.verifiedBusinesses.toLocaleString('en-IN'), label: 'KYC-verified businesses' });
    }
    if (platformStats.activeListings > 0) {
      items.push({ value: platformStats.activeListings.toLocaleString('en-IN'), label: 'Live Listings' });
    }
    if (platformStats.inventoryValueListed > 0) {
      items.push({ value: formatINRShort(platformStats.inventoryValueListed), label: 'Inventory Value Listed' });
    }
    if (platformStats.categories > 0) {
      items.push({ value: platformStats.categories.toLocaleString('en-IN'), label: 'Categories' });
    }
    if (platformStats.cities > 0) {
      items.push({ value: platformStats.cities.toLocaleString('en-IN'), label: 'Cities' });
    }
    if (platformStats.completedDeals > 0) {
      items.push({ value: platformStats.completedDeals.toLocaleString('en-IN'), label: 'Deals Completed' });
    }
    return items;
  }, [platformStats]);
  // Featured listings come from the platform. The page used to show four lots from a local demo
  // catalogue, complete with prices and seller names, so a visitor saw stock nobody was selling.
  const [featured, setFeatured] = useState([]);
  const [featuredError, setFeaturedError] = useState(null);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    fetchMarketplaceProducts({ limit: 12 })
      .then(({ products: live }) => {
        if (cancelled) return;
        const highlighted = live.filter((product) => product.featured);
        setFeatured((highlighted.length ? highlighted : live).slice(0, 4));
      })
      .catch((err) => { if (!cancelled) setFeaturedError(err?.message || 'Listings cannot load right now.'); })
      .finally(() => { if (!cancelled) setFeaturedLoading(false); });
    return () => { cancelled = true; };
  }, []);
  const howSteps = isSeller
    ? [
        {
          step: '01',
          icon: '📦',
          title: 'List Surplus Stock',
          description: 'Create detailed listings for idle, slow-moving and excess inventory in a few simple steps.',
        },
        {
          step: '02',
          icon: '📈',
          title: 'Get Price Intelligence',
          description: 'Use demand signals and recovery insights to position your inventory at the right price.',
        },
        {
          step: '03',
          icon: '🎯',
          title: 'Reach Verified Buyers',
          description: 'Match your stock with relevant, verified businesses actively looking for similar inventory.',
        },
        {
          step: '04',
          icon: '🤝',
          title: 'Close Secure Deals',
          description: 'Review RFQs, negotiate confidently and complete transactions through a secure workflow.',
        },
      ]
    : [
        {
          step: '01',
          icon: '📋',
          title: 'Register & KYC',
          description: 'Create your business account. Get verified as a buyer or seller on our platform.',
        },
        {
          step: '02',
          icon: '📦',
          title: 'List or Browse',
          description: 'Sellers list surplus inventory with photos and self-declared condition. Buyers search and filter with precision.',
        },
        {
          step: '03',
          icon: '🧠',
          title: 'Get Intelligence',
          description: 'Our Inventory Intelligence Engine provides demand analysis, price recommendations, and buyer matching.',
        },
        {
          step: '04',
          icon: '🤝',
          title: 'Deal & Transact',
          description: 'Send RFQs, negotiate, close deals through secure escrow. Fast, transparent, and verified.',
        },
      ];

  return (
    <div className={styles.page}>
      <PublicNavbar variant="default" />

      {/* ════════════════════════════════════════════
          HERO SECTION
      ════════════════════════════════════════════ */}
      <main>
      <section className={styles.hero} aria-label="Hero">
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <div className={styles.heroLeft}>
            <p className={styles.heroEyebrow} aria-label="Eyebrow text">
              SURPLUS TODAY. OPPORTUNITY TOMORROW.
            </p>
            <h1 className={styles.heroHeadline}>
              Turn Dead Stock<br />
              into <span className={styles.heroAccent}>Live Deals.</span>
            </h1>
            <p className={styles.heroSubtext}>
              India's trusted B2B platform to buy and sell surplus,
              slow-moving and excess inventory with intelligent insights.
            </p>
            <div className={styles.heroCTAs}>
              {!isSeller && (
                <Link to="/marketplace" className={styles.btnPrimary} id="hero-browse-btn">
                  Browse Inventory <ArrowRight size={18} />
                </Link>
              )}
              {!isBuyer && (
                <Link to="/dashboard" className={styles.btnSecondary} id="hero-sell-btn">
                  Sell Your Inventory
                </Link>
              )}
            </div>

            {/* Trust signals */}
            <div className={styles.trustBar}>
              <span className={styles.trustItem}>
                <ShieldCheck size={16} className={styles.trustIcon} />
                KYC-verified businesses
              </span>
              <span className={styles.trustItem}>
                <Lock size={16} className={styles.trustIcon} />
                Secure Transactions
              </span>
              <span className={styles.trustItem}>
                <BarChart3 size={16} className={styles.trustIcon} />
                AI-Powered Market Insights
              </span>
              <span className={styles.trustItem}>
                <Truck size={16} className={styles.trustIcon} />
                A Smarter Supply Chain
              </span>
            </div>
          </div>

          {/* Floating stats card */}
          <div className={styles.heroRight}>
            <div className={styles.statsCard}>
              {heroStats.length > 0 && (
                <div className={styles.statsGrid}>
                  {heroStats.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <div className={styles.statItem} key={tile.label}>
                        <div className={styles.statIcon} style={tile.tint}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <p className={styles.statValue}>{tile.value}</p>
                          <p className={styles.statLabel}>{tile.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className={styles.statsCardFooter}>
                <span className={styles.statsGoodBusinesses}>
                  "GOOD BUSINESSES DON'T LET STOCK GO TO WASTE."
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          CATEGORY GRID
      ════════════════════════════════════════════ */}
      {!isSeller && (
      <section className={styles.categoriesSection} aria-labelledby="categories-heading">
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 id="categories-heading" className={styles.sectionTitle}>
                Explore by Category
              </h2>
              <p className={styles.sectionSubtitle}>
                Surplus inventory across multiple industries
              </p>
            </div>
            <Link to="/marketplace" className={styles.viewAllLink} id="view-all-categories-btn">
              View All Categories <ChevronRight size={16} />
            </Link>
          </div>

          <div className={styles.categoriesGrid}>
            {categories.map((cat, index) => {
              const liveCount = platformStats?.listingsByCategory?.[cat.name] ?? null;
              return (
              <Link
                key={cat.id}
                to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                className={`${styles.categoryCard} anim-fadeInUp`}
                style={{ animationDelay: `${index * 60}ms` }}
                id={`category-${cat.id}`}
              >
                <div className={styles.categoryIconWrap}>
                  <CategoryIcon categoryId={cat.id} size={36} />
                </div>
                <span className={styles.categoryName}>{cat.name}</span>
                <span className={styles.categoryCount}>
                  {liveCount === null ? 'Browse category' : `${liveCount.toLocaleString('en-IN')} listing${liveCount === 1 ? '' : 's'}`}
                </span>
              </Link>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* ════════════════════════════════════════════
          FEATURED LISTINGS
      ════════════════════════════════════════════ */}
      {!isSeller && (
      <section className={styles.featuredSection} aria-labelledby="featured-heading">
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 id="featured-heading" className={styles.sectionTitle}>
                Featured Listings
              </h2>
              <p className={styles.sectionSubtitle}>
                High-value surplus inventory from verified B2B sellers
              </p>
            </div>
            <Link to="/marketplace" className={styles.viewAllLink} id="view-all-listings-btn">
              View All Listings <ChevronRight size={16} />
            </Link>
          </div>

          <div className={styles.featuredGrid}>
            {featuredLoading && <p className={styles.sectionSubtitle}>Loading listings…</p>}
            {!featuredLoading && featuredError && (
              <p className={styles.sectionSubtitle}>{featuredError}</p>
            )}
            {!featuredLoading && !featuredError && featured.length === 0 && (
              <p className={styles.sectionSubtitle}>No listings are live yet.</p>
            )}
            {featured.map(product => (
              <FeaturedCard key={product.id} product={product} seller={product.seller} />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ════════════════════════════════════════════
          HOW IT WORKS
      ════════════════════════════════════════════ */}
      <section className={styles.howItWorks} aria-labelledby="how-it-works-heading">
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeaderCenter}>
            <h2 id="how-it-works-heading" className={styles.sectionTitle}>
              {isSeller ? 'Turn Surplus into Revenue' : 'How Dead2Deal Works'}
            </h2>
            <p className={styles.sectionSubtitle}>
              {isSeller
                ? 'A focused seller workflow designed to recover more value from every listing'
                : 'A simple, secure process for both buyers and sellers'}
            </p>
          </div>
          <div className={styles.howGrid}>
            {howSteps.map((step, i) => (
              <div key={step.step} className={`${styles.howCard} anim-fadeInUp`} style={{ animationDelay: `${i * 100}ms` }}>
                <div className={styles.howStep}>{step.step}</div>
                <div className={styles.howIcon}>{step.icon}</div>
                <h3 className={styles.howTitle}>{step.title}</h3>
                <p className={styles.howDesc}>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          VALUE PROPOSITION STRIP
      ════════════════════════════════════════════ */}
      <section className={styles.valueStrip} aria-label="Platform value propositions">
        <div className={styles.sectionContainer}>
          <div className={styles.valueGrid}>
            <div className={styles.valueItem}>
              <ShieldCheck size={28} className={styles.valueIcon} />
              <div>
                <h3 className={styles.valueTitle}>Verified Businesses</h3>
                <p className={styles.valueDesc}>Seller details are recorded and shown as seller-declared; business verification is checked before a seller can trade</p>
              </div>
            </div>
            <div className={styles.valueDivider} />
            <div className={styles.valueItem}>
              <Lock size={28} className={styles.valueIcon} />
              <div>
                <h3 className={styles.valueTitle}>Secure Escrow</h3>
                <p className={styles.valueDesc}>Funds held safely in escrow until delivery is confirmed by buyer</p>
              </div>
            </div>
            <div className={styles.valueDivider} />
            <div className={styles.valueItem}>
              <BarChart3 size={28} className={styles.valueIcon} />
              <div>
                <h3 className={styles.valueTitle}>Market Intelligence</h3>
                <p className={styles.valueDesc}>AI-powered demand analysis, price recommendations and buyer matching</p>
              </div>
            </div>
            <div className={styles.valueDivider} />
            <div className={styles.valueItem}>
              <MapPin size={28} className={styles.valueIcon} />
              <div>
                <h3 className={styles.valueTitle}>All India Coverage</h3>
                <p className={styles.valueDesc}>Sellers and buyers across India, in one verified marketplace</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          BOTTOM STATS BAR
      ════════════════════════════════════════════ */}
      {statsItems.length >= 2 && (
        <section className={styles.statsBar} aria-label="Platform statistics">
          <div className={styles.sectionContainer}>
            <div className={styles.statsBarGrid}>
              {statsItems.map((item, index) => (
                <React.Fragment key={item.label}>
                  {index > 0 && <div className={styles.statsBarDivider} />}
                  <div className={styles.statsBarItem}>
                    <span className={styles.statsBarValue}>{item.value}</span>
                    <span className={styles.statsBarLabel}>{item.label}</span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════
          CTA SECTION
      ════════════════════════════════════════════ */}
      <section className={styles.ctaSection} aria-labelledby="cta-heading">
        <div className={styles.sectionContainer}>
          <div className={styles.ctaCard}>
            <div className={styles.ctaContent}>
              <h2 id="cta-heading" className={styles.ctaTitle}>
                {isBuyer ? (
                  <>Ready to Source Quality Surplus<br />at Better Prices?</>
                ) : (
                  <>Ready to Turn Your Idle Inventory<br />into Revenue?</>
                )}
              </h2>
              <p className={styles.ctaSubtitle}>
                {isBuyer
                  ? 'Discover verified industrial inventory from trusted businesses across India.'
                  : 'List your surplus stock and start receiving offers from verified buyers.'}
              </p>
              <div className={styles.ctaActions}>
                {!isBuyer && (
                  <Link to={isSeller ? '/dashboard' : '/signup'} className={styles.ctaBtnPrimary} id="cta-sell-signup-btn">
                    Start Selling — It's Free <ArrowRight size={18} />
                  </Link>
                )}
                {!isSeller && (
                  <Link to="/marketplace" className={styles.ctaBtnSecondary} id="cta-browse-btn">
                    Browse Inventory
                  </Link>
                )}
              </div>
            </div>
            <div className={styles.ctaDecoration}>
              <div className={styles.ctaCircle1} />
              <div className={styles.ctaCircle2} />
            </div>
          </div>
        </div>
      </section>
      </main>

      <Footer />
    </div>
  );
}
