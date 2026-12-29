import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ShieldCheck, Lock, BarChart3, Truck,
  TrendingUp, Building2, Package, ChevronRight,
  MapPin, Star
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { useAuth } from '../../context/AuthContext';
import { categories } from '../../data/categories';
import { platformStats } from '../../data/insights';
import { products } from '../../data/products';
import { sellers } from '../../data/sellers';
import styles from './LandingPage.module.css';

// ── Helpers ──────────────────────────────────────────────────
const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount);

const conditionColorMap = {
  'New / Unused': { bg: '#ecfdf5', color: '#059669' },
  'Open Box':     { bg: '#e0f2fe', color: '#0284c7' },
  'Used':         { bg: '#fef3c7', color: '#d97706' },
  'Refurbished':  { bg: '#ede9fe', color: '#7c3aed' },
};

// ── Category Icons (SVG emoji wrappers for visual richness) ──
const CategoryIcon = ({ emoji, size = 40 }) => (
  <span style={{ fontSize: size, lineHeight: 1 }} role="img">{emoji}</span>
);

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
export default function LandingPage() {
  const { isBuyer, isSeller } = useAuth();
  const featured = products.filter(p => p.featured).slice(0, 4);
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
                Verified Businesses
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
              <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                  <div className={styles.statIcon} style={{ background: 'rgba(5,150,105,0.15)', color: 'var(--color-emerald-400)' }}>
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <p className={styles.statValue}>₹850Cr+</p>
                    <p className={styles.statLabel}>Inventory Value Listed</p>
                  </div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statIcon} style={{ background: 'rgba(59,99,168,0.15)', color: '#6ea8fe' }}>
                    <Building2 size={20} />
                  </div>
                  <div>
                    <p className={styles.statValue}>2,500+</p>
                    <p className={styles.statLabel}>Verified Businesses</p>
                  </div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statIcon} style={{ background: 'rgba(124,58,237,0.15)', color: '#c084fc' }}>
                    <Package size={20} />
                  </div>
                  <div>
                    <p className={styles.statValue}>45,000+</p>
                    <p className={styles.statLabel}>Products Across Categories</p>
                  </div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statIcon} style={{ background: 'rgba(217,119,6,0.15)', color: '#fbbf24' }}>
                    <Star size={20} />
                  </div>
                  <div>
                    <p className={styles.statValue}>78%</p>
                    <p className={styles.statLabel}>Average Recovery Rate</p>
                  </div>
                </div>
              </div>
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
            {categories.map((cat, index) => (
              <Link
                key={cat.id}
                to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                className={`${styles.categoryCard} anim-fadeInUp`}
                style={{ animationDelay: `${index * 60}ms` }}
                id={`category-${cat.id}`}
                aria-label={`Browse ${cat.name} — ${cat.listingCount} listings`}
              >
                <div className={styles.categoryIconWrap}>
                  <CategoryIcon emoji={cat.icon} size={36} />
                </div>
                <span className={styles.categoryName}>{cat.name}</span>
                <span className={styles.categoryCount}>{cat.listingCount.toLocaleString('en-IN')} listings</span>
              </Link>
            ))}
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
            {featured.map(product => {
              const seller = sellers.find(s => s.id === product.sellerId);
              return (
                <FeaturedCard key={product.id} product={product} seller={seller} />
              );
            })}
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
                <p className={styles.valueDesc}>Every seller is KYC-verified with GST validation and background check</p>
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
                <p className={styles.valueDesc}>Serving 200+ cities with a network of {platformStats.verifiedBusinesses} verified businesses</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          BOTTOM STATS BAR
      ════════════════════════════════════════════ */}
      <section className={styles.statsBar} aria-label="Platform statistics">
        <div className={styles.sectionContainer}>
          <div className={styles.statsBarGrid}>
            <div className={styles.statsBarItem}>
              <span className={styles.statsBarValue}>{platformStats.verifiedBusinesses}</span>
              <span className={styles.statsBarLabel}>Verified Businesses</span>
            </div>
            <div className={styles.statsBarDivider} />
            <div className={styles.statsBarItem}>
              <span className={styles.statsBarValue}>{platformStats.inventoryValueListed}</span>
              <span className={styles.statsBarLabel}>Inventory Value Listed</span>
            </div>
            <div className={styles.statsBarDivider} />
            <div className={styles.statsBarItem}>
              <span className={styles.statsBarValue}>{platformStats.productsAcrossCategories}</span>
              <span className={styles.statsBarLabel}>Products Across Categories</span>
            </div>
            <div className={styles.statsBarDivider} />
            <div className={styles.statsBarItem}>
              <span className={styles.statsBarValue}>{platformStats.averageRecoveryRate}</span>
              <span className={styles.statsBarLabel}>Average Recovery Rate</span>
            </div>
            <div className={styles.statsBarDivider} />
            <div className={styles.statsBarItem}>
              <span className={styles.statsBarValue}>{platformStats.citiesCovered}</span>
              <span className={styles.statsBarLabel}>Cities Covered</span>
            </div>
          </div>
        </div>
      </section>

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
                  : 'Join 2,500+ verified businesses already using Dead2Deal to recover value from surplus stock.'}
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

      <Footer />
    </div>
  );
}
