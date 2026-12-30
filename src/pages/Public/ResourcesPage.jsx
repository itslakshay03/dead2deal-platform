import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, FileText, Download, CheckCircle2,
  ChevronRight, Search, X, Tag, Sparkles, HelpCircle,
  Clock, ArrowRight
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './ResourcesPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

const RESOURCES = [
  {
    id: 'res_01',
    title: 'Inventory Recovery Guide',
    category: 'Sellers',
    readTime: '6 min read',
    summary: 'A strategic blueprint for identifying aging, slow-moving, and obsolete factory stock before carrying costs erode book value.',
    downloadName: 'Dead2Deal_Inventory_Recovery_Playbook.pdf',
    keyPoints: [
      'The 90-day aging audit: Categorizing idle inventory by turnover rate',
      'Calculating true carrying costs: Storage, insurance, opportunity cost',
      'Preparing photographic and serial number evidence packages',
      'Minimizing balance sheet write-offs through staged discounting',
    ],
    fullContent: `Industrial facilities in India routinely hold working capital in dormant spares and surplus raw materials. This guide sets out a framework to inventory your warehouses, value what is sitting idle, and list it for sale on Dead2Deal.`,
  },
  {
    id: 'res_02',
    title: 'Selling Surplus Inventory',
    category: 'Sellers',
    readTime: '5 min read',
    summary: 'Best practices for drafting high-converting surplus listings with transparent condition declarations and competitive MOQs.',
    downloadName: 'Surplus_Selling_Best_Practices.pdf',
    keyPoints: [
      'High-impact listing titles and manufacturer specifications',
      'Why seller-declared condition with invoice proof gets 3x more RFQs',
      'Setting realistic Minimum Order Quantities (MOQ) for bulk buyers',
      'Handling counter-offers and multi-lot split requests safely',
    ],
    fullContent: `Effective surplus listing is not about dumping dead stock; it is about presenting verified opportunity inventory to procurement managers who are actively seeking fast delivery and reasonable pricing.`,
  },
  {
    id: 'res_03',
    title: 'Buying Industrial Inventory',
    category: 'Buyers',
    readTime: '7 min read',
    summary: 'How procurement teams and manufacturers safely source genuine capital machinery, electrical switchgear, and raw materials.',
    downloadName: 'Industrial_Procurement_Handbook.pdf',
    keyPoints: [
      'Verifying seller credentials and GSTIN active status',
      'Validating test certificates, original OEM invoices, and warranties',
      'Arranging third-party pre-dispatch inspections at seller yards',
      'Leveraging escrow protection to guarantee receipt before fund release',
    ],
    fullContent: `Smart plant managers use surplus channels to avoid long OEM lead times and to spend less than new. This handbook provides checklists to check equipment integrity before you buy.`,
  },
  {
    id: 'res_04',
    title: 'RFQ & Negotiation Guide',
    category: 'Buyers',
    readTime: '4 min read',
    summary: 'Mastering the Request for Quotation workflow to secure optimal lot rates, freight terms, and delivery timelines.',
    downloadName: 'Dead2Deal_RFQ_Negotiation_Template.pdf',
    keyPoints: [
      'Structuring your RFQ requirements to avoid ambiguity',
      'Incoterms for domestic B2B freight (Ex-Works vs FOR Destination)',
      'Understanding realistic discount bands across product categories',
      'Formalizing acceptance through platform-verified proforma invoices',
    ],
    fullContent: `Submitting a specific, well-articulated RFQ signals genuine enterprise buying intent. Learn how to draft requirements that get prompt, competitive responses from vetted sellers.`,
  },
  {
    id: 'res_05',
    title: 'Inventory Valuation Guide',
    category: 'Valuation',
    readTime: '8 min read',
    summary: 'Commercial valuation methodologies for surplus industrial assets, machinery, and slow-moving spares in India.',
    downloadName: 'B2B_Surplus_Valuation_Model.pdf',
    keyPoints: [
      'Depreciated replacement cost vs secondary market realization',
      'Impact of packaging integrity and OEM warranty validity',
      'Scrap floor benchmark: Ensuring recovery exceeds raw metal salvage',
      'Tax implications and GST reversal considerations for surplus liquidation',
    ],
    fullContent: `Accurately pricing surplus is critical. Pricing too close to new OEM rates discourages buyers, while pricing too low leaves substantial enterprise value on the table. Use our formula to hit the sweet spot.`,
  },
  {
    id: 'res_06',
    title: 'Seller Best Practices',
    category: 'Sellers',
    readTime: '5 min read',
    summary: 'Operational guidelines for warehouse packaging, dispatch timelines, invoice generation, and escrow compliance.',
    downloadName: 'Seller_Operational_Standard_Operating_Procedure.pdf',
    keyPoints: [
      'Standardized B2B packing for heavy machinery and sensitive electronics',
      'Waybill (E-Way Bill) compliance and transport documentation',
      'Speedy dispatch turnaround: Why 48-hour fulfillment boosts seller score',
      'Resolving delivery discrepancy claims amicably and swiftly',
    ],
    fullContent: `A complete seller profile helps buyers trust what they see: verified details, clear condition declarations and current stock. That is what makes a listing easier to act on.`,
  },
];

export default function ResourcesPage() {
  usePageMeta({ title: 'Resources and guides | Dead2Deal', description: 'Guides on valuing and selling surplus industrial inventory, written for sellers and buyers on Dead2Deal.' });
  const [selectedCat, setSelectedCat] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModal, setActiveModal] = useState(null);
  const [downloadSuccess, setDownloadSuccess] = useState(null);

  const categories = ['All', 'Sellers', 'Buyers', 'Valuation'];

  const filteredResources = RESOURCES.filter(res => {
    const matchesCat = selectedCat === 'All' || res.category === selectedCat;
    const matchesSearch =
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleDownload = (e, res) => {
    e.stopPropagation();
    setDownloadSuccess(`Downloaded "${res.downloadName}" successfully.`);
    setTimeout(() => setDownloadSuccess(null), 4000);
  };

  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.badge}>
            <Sparkles size={14} />
            <span>Dead2Deal Knowledge Hub</span>
          </div>
          <h1 className={styles.heroTitle}>
            Industrial Inventory Resources &amp; Guides
          </h1>
          <p className={styles.heroSubtitle}>
            Practical handbooks, valuation frameworks, procurement playbooks, and best practices to help businesses buy and sell surplus inventory effectively.
          </p>

          {/* Search bar */}
          <div className={styles.searchBar}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search guides, valuation formulas, or RFQ tips..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
              aria-label="Search the guides"
            />
            {searchQuery && (
              <button className={styles.clearBtn} onClick={() => setSearchQuery('')}>
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <section className={styles.mainSection}>
        <div className={styles.container}>
          {/* Category Filter Pills */}
          <div className={styles.filterRow}>
            <div className={styles.pills}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`${styles.filterPill} ${selectedCat === cat ? styles.filterPillActive : ''}`}
                  onClick={() => setSelectedCat(cat)}
                  type="button"
                >
                  {cat === 'All' ? 'All Guides' : cat}
                </button>
              ))}
            </div>
            <Link to="/faq" className={styles.faqLink}>
              <HelpCircle size={15} /> Frequently Asked Questions (FAQ) &rarr;
            </Link>
          </div>

          {/* Download notice */}
          {downloadSuccess && (
            <div className={styles.alertSuccess}>
              <CheckCircle2 size={18} />
              <span>{downloadSuccess}</span>
            </div>
          )}

          {/* Resources Cards */}
          <div className={styles.grid}>
            {filteredResources.map((res) => (
              <div
                key={res.id}
                className={styles.card}
                onClick={() => setActiveModal(res)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setActiveModal(res)}
              >
                <div className={styles.cardHeader}>
                  <span className={styles.categoryBadge}>{res.category}</span>
                  <span className={styles.readTime}>
                    <Clock size={13} /> {res.readTime}
                  </span>
                </div>

                <h3 className={styles.cardTitle}>{res.title}</h3>
                <p className={styles.cardSummary}>{res.summary}</p>

                <div className={styles.pointsList}>
                  {res.keyPoints.slice(0, 3).map((pt, idx) => (
                    <div key={idx} className={styles.pointItem}>
                      <CheckCircle2 size={13} className={styles.pointCheck} />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>

                <div className={styles.cardFooter}>
                  <button
                    className={styles.readBtn}
                    onClick={() => setActiveModal(res)}
                    type="button"
                  >
                    Read Guide <ChevronRight size={14} />
                  </button>
                  <button
                    className={styles.downloadBtn}
                    onClick={(e) => handleDownload(e, res)}
                    title="Download Guide PDF"
                    type="button"
                  >
                    <Download size={14} /> PDF
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredResources.length === 0 && (
            <div className={styles.emptySearch}>
              <BookOpen size={36} />
              <h3>No resources found</h3>
              <p>Try searching with different terms or selecting another category.</p>
              <button
                className={styles.resetBtn}
                onClick={() => { setSelectedCat('All'); setSearchQuery(''); }}
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Bottom Help Banner */}
          <div className={styles.helpBox}>
            <div className={styles.helpText}>
              <h3>Need tailored assistance for high-value liquidation?</h3>
              <p>Our industrial valuation specialists can assist your enterprise with on-site cataloging, pricing analysis, and dedicated buyer matching.</p>
            </div>
            <Link to="/contact" className={styles.helpCta}>
              Speak with Operations <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Reader Modal */}
      {activeModal && (
        <div className={styles.modalOverlay} onClick={() => setActiveModal(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.categoryBadge}>{activeModal.category}</span>
                <h2 className={styles.modalTitle}>{activeModal.title}</h2>
                <span className={styles.readTime}>
                  <Clock size={13} /> {activeModal.readTime}
                </span>
              </div>
              <button className={styles.closeBtn} onClick={() => setActiveModal(null)}>
                <X size={20} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <p className={styles.modalSummary}>{activeModal.summary}</p>
              <hr className={styles.modalDivider} />
              <h4>Overview &amp; Implementation</h4>
              <p className={styles.modalText}>{activeModal.fullContent}</p>
              <h4>Key Action Steps</h4>
              <ul className={styles.modalList}>
                {activeModal.keyPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className={styles.modalFooter}>
              <button
                className={styles.modalDownloadBtn}
                onClick={(e) => handleDownload(e, activeModal)}
              >
                <Download size={16} /> Download {activeModal.downloadName}
              </button>
              <button
                className={styles.modalCloseBtn}
                onClick={() => setActiveModal(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
