import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, PackageCheck, Send, MessageSquareCheck,
  Scale, CheckCircle2, ShieldCheck, TrendingUp,
  ArrowRight, Sparkles, Building2, ChevronRight, HelpCircle
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './HowItWorksPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

const STEPS = [
  {
    step: 1,
    title: 'Browse & Discover Inventory',
    summary: 'Search live B2B surplus listings across the platform’s industrial categories, with stock levels taken from each seller’s own listing.',
    buyerDetail: 'Filter by category, city, seller verification status, MOQ, and seller-declared condition without confusing grading codes.',
    sellerDetail: 'List your idle stock in under 3 minutes with photo evidence, invoices, and minimum order quantities.',
    icon: Search,
    color: '#059669',
    tag: 'Discovery',
  },
  {
    step: 2,
    title: 'Find Suitable Business Inventory',
    summary: 'Evaluate genuine technical specifications, manufacturer origin, serial numbers, and storage condition reports.',
    buyerDetail: 'Inspect high-res photos, manufacturer certificates, batch numbers, and seller history before committing.',
    sellerDetail: 'Get matched with verified procurement managers and industrial buyers actively searching for your materials.',
    icon: PackageCheck,
    color: '#0284c7',
    tag: 'Evaluation',
  },
  {
    step: 3,
    title: 'Send Enquiry or RFQ',
    summary: 'Submit a formal Request for Quotation (RFQ) directly specifying target quantity, destination pincode, and required delivery date.',
    buyerDetail: 'Request custom pricing, split lots, or staggered delivery schedules tailored to your factory requirements.',
    sellerDetail: 'Receive instant notifications for high-intent RFQs directly from verified enterprise buyers.',
    icon: Send,
    color: '#d97706',
    tag: 'Commercial Intent',
  },
  {
    step: 4,
    title: 'Seller Responds with Formal Offer',
    summary: 'The listing owner reviews your requirements and counters or accepts with a structured, transparent B2B proposal.',
    buyerDetail: 'Receive transparent pricing with the unit rate, the GST rate that applies to the order, and the logistics terms, all itemised on the order summary.',
    sellerDetail: 'Generate standardized commercial offers with customized validity windows and terms in one click.',
    icon: MessageSquareCheck,
    color: '#7c3aed',
    tag: 'Formal Proposal',
  },
  {
    step: 5,
    title: 'Negotiate Terms & Lot Sizes',
    summary: 'Collaborate directly via Dead2Deal’s structured negotiation channel to finalize lot sizes, pricing, and freight responsibilities.',
    buyerDetail: 'Counter-offer on lot pricing or request pre-dispatch physical inspection at seller warehouse.',
    sellerDetail: 'Adjust minimum order quantities or offer tiered volume discounts to close deals faster.',
    icon: Scale,
    color: '#2563eb',
    tag: 'Agreement',
  },
  {
    step: 6,
    title: 'Accept the Deal & Lock Inventory',
    summary: 'Both parties sign off on terms. Inventory is immediately reserved to prevent duplicate sales.',
    buyerDetail: 'Formal Deal Agreement generated with proforma invoice and standardized commercial protections.',
    sellerDetail: 'Stock is marked reserved and pre-dispatch preparation is initiated at your facility.',
    icon: CheckCircle2,
    color: '#059669',
    tag: 'Deal Lock',
  },
  {
    step: 7,
    title: 'Secure Settlement & Dispatch',
    summary: 'Funds are protected in trusted banking escrow. Seller dispatches via verified freight carriers with live tracking.',
    buyerDetail: 'Payment is safeguarded until you physically inspect and confirm delivery at your factory gate.',
    sellerDetail: 'Guaranteed payment released straight to your registered corporate bank account post-acceptance.',
    icon: ShieldCheck,
    color: '#0d9488',
    tag: 'Escrow & Logistics',
  },
  {
    step: 8,
    title: 'Recover Capital & Eradicate Waste',
    summary: 'Turn frozen working capital into active cash flow while buyers procure genuine inventory at sensible market rates.',
    buyerDetail: 'Buy surplus instead of new where the condition suits: what you save is the gap between the seller’s price and the new quote you hold.',
    sellerDetail: 'Clear warehouse rack space, eliminate carrying costs, and optimize balance sheet liquidity.',
    icon: TrendingUp,
    color: '#10b981',
    tag: 'Value Realized',
  },
];

export default function HowItWorksPage() {
  usePageMeta({ title: 'How Dead2Deal works | Dead2Deal', description: 'How buying and selling surplus inventory works on Dead2Deal: listings, requests for quotation, orders, payment and disputes.' });
  const [role, setRole] = useState('buyer'); // 'buyer' or 'seller'

  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.badge}>
            <Sparkles size={14} />
            <span>Dead2Deal Step-by-Step Operating Workflow</span>
          </div>
          <h1 className={styles.heroTitle}>
            How Dead2Deal Works
          </h1>
          <p className={styles.heroSubtitle}>
            From dormant warehouse stock to verified commercial recovery.
            Here is how industrial buyers and sellers safely trade surplus inventory in 8 seamless steps.
          </p>

          {/* Toggle */}
          <div className={styles.roleToggleWrap}>
            <button
              className={`${styles.roleBtn} ${role === 'buyer' ? styles.roleBtnActive : ''}`}
              onClick={() => setRole('buyer')}
              type="button"
            >
              <Building2 size={16} /> I Want to Buy Surplus Inventory
            </button>
            <button
              className={`${styles.roleBtn} ${role === 'seller' ? styles.roleBtnActive : ''}`}
              onClick={() => setRole('seller')}
              type="button"
            >
              <TrendingUp size={16} /> I Want to Sell Excess Stock
            </button>
          </div>
        </div>
      </section>

      {/* 8-Step Timeline Section */}
      <section className={styles.timelineSection}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              The 8-Step Deal Lifecycle ({role === 'buyer' ? 'Buyer Perspective' : 'Seller Perspective'})
            </h2>
            <p className={styles.sectionDesc}>
              A transparent, reliable process designed to eliminate commercial risk for both counterparties.
            </p>
          </div>

          <div className={styles.stepsGrid}>
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className={styles.stepCard}>
                  <div className={styles.stepHeader}>
                    <div className={styles.stepNumBadge} style={{ borderColor: item.color }}>
                      <span>Step {item.step}</span>
                    </div>
                    <span className={styles.stepTag}>{item.tag}</span>
                  </div>

                  <div className={styles.stepIconWrap} style={{ background: `${item.color}15`, color: item.color }}>
                    <Icon size={24} />
                  </div>

                  <h3 className={styles.stepCardTitle}>{item.title}</h3>
                  <p className={styles.stepSummary}>{item.summary}</p>

                  <div className={styles.perspectiveBox}>
                    <span className={styles.perspectiveLabel}>
                      {role === 'buyer' ? '🔹 For Buyers:' : '🔸 For Sellers:'}
                    </span>
                    <p className={styles.perspectiveText}>
                      {role === 'buyer' ? item.buyerDetail : item.sellerDetail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Value comparison strip */}
          <div className={styles.valueStrip}>
            <div className={styles.valueCol}>
              <h4>For Industrial Buyers</h4>
              <ul>
                <li>✓ Certified seller-declared condition with photo & invoice evidence</li>
                <li>✓ Surplus pricing on capital machinery, parts and industrial raw materials, with the condition declared on every listing</li>
                <li>✓ Secured escrow payments — zero risk of non-delivery</li>
                <li>✓ Direct negotiation with factory owners and authorized distributors</li>
              </ul>
              <Link to="/marketplace" className={styles.primaryBtn}>
                Explore Marketplace <ArrowRight size={16} />
              </Link>
            </div>
            <div className={styles.valueCol}>
              <h4>For Industrial Sellers</h4>
              <ul>
                <li>✓ Monetize slow-moving, obsolete, or cancelled-project inventory</li>
                <li>✓ Reach the verified manufacturing and infra buyers already registered on the platform</li>
                <li>✓ Complete control over pricing, MOQs, and accepted terms</li>
                <li>✓ Guaranteed settlement directly to corporate bank account</li>
              </ul>
              <Link to="/signup" className={styles.secondaryBtn}>
                Register as Seller <ChevronRight size={16} />
              </Link>
            </div>
          </div>

          {/* Quick FAQ pointer */}
          <div className={styles.faqBanner}>
            <div className={styles.faqBannerLeft}>
              <HelpCircle size={28} className={styles.faqIcon} />
              <div>
                <h4>Have questions about escrow, logistics, or verification?</h4>
                <p>Read our comprehensive FAQ or contact our operations team in New Delhi.</p>
              </div>
            </div>
            <div className={styles.faqBannerRight}>
              <Link to="/faq" className={styles.faqBtn}>Visit FAQ</Link>
              <Link to="/contact" className={styles.contactBtn}>Contact Operations</Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
