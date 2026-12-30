import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown, ChevronUp, Search, HelpCircle,
  ShieldCheck, ArrowRight, MessageSquare, Sparkles, X
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './FAQPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

const FAQS = [
  {
    category: 'Buying',
    question: 'How do I know the condition of surplus machinery before buying?',
    answer: 'Every listing on Dead2Deal uses explicit seller-declared conditions: New / Unused, Open Box, Used, or Refurbished. We do not use confusing letter grading. Sellers provide high-definition photos, operational videos, original OEM invoices, and maintenance logs. Furthermore, buyers can request third-party pre-dispatch inspection at the seller’s warehouse.',
  },
  {
    category: 'Buying',
    question: 'What is the minimum order quantity (MOQ)?',
    answer: 'MOQs are established by the seller for each listing to reflect wholesale bulk efficiency. However, you can use our RFQ feature to propose split lot purchases or staggered delivery batches directly to the seller.',
  },
  {
    category: 'Selling',
    question: 'How much does it cost to list surplus stock on Dead2Deal?',
    answer: 'Standard inventory listing is completely free. Dead2Deal charges a modest platform success fee (typically 2% to 4%) only when a deal successfully closes and payment is safely released to your corporate account.',
  },
  {
    category: 'Selling',
    question: 'How quickly can I expect to liquidate idle inventory?',
    answer: 'Our average time-to-deal for well-priced industrial assets with full invoice and photographic evidence is 14 to 28 days. Listings in high-demand categories such as electrical switchgear, CNC machinery, and packaging polymers frequently receive inquiries within 48 hours.',
  },
  {
    category: 'Pricing & RFQs',
    question: 'How does the RFQ and negotiation process work?',
    answer: 'When you submit a Request for Quotation (RFQ), the seller receives immediate notification and has up to 72 hours to respond with a formal offer. Counterparties can exchange counter-offers, adjust volume tiers, and clarify freight terms before mutual acceptance.',
  },
  {
    category: 'Pricing & RFQs',
    question: 'Are prices inclusive of GST and freight?',
    answer: 'Listed prices indicate the Ex-Works base unit rate before GST. During the formal RFQ / Offer stage, applicable GST (typically 18%) and freight charges are clearly calculated line-by-line before contract finalization.',
  },
  {
    category: 'Logistics & Inspection',
    question: 'Who handles shipping and transportation of heavy industrial goods?',
    answer: 'Parties can either agree on Ex-Works (buyer arranges vehicle) or FOR Destination (seller arranges freight). Dead2Deal is integrated with leading domestic logistics carriers (V-Trans, TCI Freight, Gati) to provide discounted bulk freight quotes and live GPS tracking.',
  },
  {
    category: 'Logistics & Inspection',
    question: 'What happens if goods received do not match the declared condition?',
    answer: 'All payments remain secured in Dead2Deal banking escrow during the 48-hour inspection window post-delivery. If goods deviate materially from seller-declared condition, our dispute resolution team halts payout, coordinates return logistics, and refunds your escrow deposit.',
  },
  {
    category: 'Verification & Escrow',
    question: 'How does the escrow payment protection work?',
    answer: 'Buyers transfer deal funds to a dedicated RBI-compliant tripartite escrow account. The seller is notified to dispatch goods knowing payment is 100% secured. Funds are only transferred to the seller after the buyer confirms arrival and signs the delivery acceptance challan.',
  },
  {
    category: 'Verification & Escrow',
    question: 'Are all sellers and buyers verified?',
    answer: 'Yes. Dead2Deal verifies GSTIN registrations, MCA company master data, and corporate bank accounts before counterparties can execute transactions on the platform. Look for the "Verified Business" badge next to company names.',
  },
];

const CATEGORIES = ['All', 'Buying', 'Selling', 'Pricing & RFQs', 'Logistics & Inspection', 'Verification & Escrow'];

export default function FAQPage() {
  usePageMeta({
    title: 'Help and FAQ | Dead2Deal',
    description: 'Answers to the questions buyers and sellers ask about buying, selling, payments, disputes and verification on Dead2Deal.',
  });
  const [selectedCat, setSelectedCat] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(null);

  const toggleAccordion = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const filteredFaqs = FAQS.filter((faq) => {
    const matchesCat = selectedCat === 'All' || faq.category === selectedCat;
    const matchesSearch =
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.badge}>
            <Sparkles size={14} />
            <span>Help &amp; Knowledge Center</span>
          </div>
          <h1 className={styles.heroTitle}>Frequently Asked Questions</h1>
          <p className={styles.heroSubtitle}>
            Everything you need to know about trading surplus industrial inventory, RFQ negotiation, escrow security, and seller verification on Dead2Deal.
          </p>

          {/* Search Bar */}
          <div className={styles.searchBar}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by keyword (e.g., escrow, MOQ, GST, inspection)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
            {searchQuery && (
              <button className={styles.clearBtn} onClick={() => setSearchQuery('')}>
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Section */}
      <section className={styles.mainSection}>
        <div className={styles.container}>

          {/* Category Tabs */}
          <div className={styles.tabsWrap}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`${styles.tabBtn} ${selectedCat === cat ? styles.tabBtnActive : ''}`}
                onClick={() => setSelectedCat(cat)}
                type="button"
              >
                {cat}
              </button>
            ))}
          </div>

          {/* FAQ Accordion List */}
          <div className={styles.faqList}>
            {filteredFaqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div key={index} className={`${styles.faqCard} ${isOpen ? styles.faqCardOpen : ''}`}>
                  <button
                    className={styles.faqQuestion}
                    onClick={() => toggleAccordion(index)}
                    aria-expanded={isOpen}
                    type="button"
                  >
                    <span className={styles.categoryPill}>{faq.category}</span>
                    <span className={styles.questionText}>{faq.question}</span>
                    <span className={styles.toggleIcon}>
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className={styles.faqAnswer}>
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {filteredFaqs.length === 0 && (
            <div className={styles.emptyState}>
              <HelpCircle size={36} />
              <h3>No matching questions found</h3>
              <p>Try searching for a different keyword or browse our full guide library.</p>
              <button
                className={styles.resetBtn}
                onClick={() => { setSelectedCat('All'); setSearchQuery(''); }}
                type="button"
              >
                Show All FAQs
              </button>
            </div>
          )}

          {/* Support Banner */}
          <div className={styles.supportBanner}>
            <div className={styles.supportLeft}>
              <MessageSquare size={32} className={styles.supportIcon} />
              <div>
                <h3>Still have an unanswered question?</h3>
                <p>Our operations team is available Monday to Saturday to assist with deal inquiries.</p>
              </div>
            </div>
            <div className={styles.supportRight}>
              <Link to="/contact" className={styles.contactBtn}>
                Contact Operations Desk <ArrowRight size={16} />
              </Link>
            </div>
          </div>

        </div>
      </section>

      <Footer />
    </div>
  );
}
