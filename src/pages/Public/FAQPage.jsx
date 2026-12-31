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
    answer: 'Every listing carries a condition the seller declares: New / Unused, Open Box, Used or Refurbished. It is the seller\u2019s declaration, not a grade we issue, so the listing shows it as seller-declared. Ask the seller anything you need through the offer thread before you commit, and agree an inspection in writing. Where a listing has no photo, the seller has not uploaded one yet.',
  },
  {
    category: 'Buying',
    question: 'What is the minimum order quantity (MOQ)?',
    answer: 'Each seller sets the MOQ on each listing. If you need less, or want the lot split across deliveries, send a request for quotation with the quantity and terms you want and the seller can accept or counter it.',
  },
  {
    category: 'Selling',
    question: 'How much does it cost to list surplus stock on Dead2Deal?',
    answer: 'Listing inventory costs nothing. When a deal closes, Dead2Deal applies its platform fee. The rate is Dead2Deal\u2019s own commercial term, so it is configured on the platform rather than printed here, and it is shown on the order summary before payment is taken.',
  },
  {
    category: 'Selling',
    question: 'How quickly can I expect to liquidate idle inventory?',
    answer: 'We do not publish an average time to deal, because it depends on the category, the price and how complete your listing is. What the platform does is put your listing in front of buyers browsing that category, and notify you the moment an offer arrives.',
  },
  {
    category: 'Pricing & RFQs',
    question: 'How does the RFQ and negotiation process work?',
    answer: 'You send a request for quotation from the listing with the quantity, target price and terms you want. The seller is notified and answers with an offer or a counter-offer. Every round is recorded on the offer, and an order is only created when an offer is accepted.',
  },
  {
    category: 'Pricing & RFQs',
    question: 'Are prices inclusive of GST and freight?',
    answer: 'The listed price is the seller\u2019s unit rate for the goods only. GST on the goods is added to the order total at the rate the platform holds for that category, and it is shown as its own line on the invoice. Freight is quoted by the seller after they see the destination and the load, so it is not part of the order total; the invoice says so.',
  },
  {
    category: 'Logistics & Inspection',
    question: 'Who handles shipping and transportation of heavy industrial goods?',
    answer: 'You and the seller agree who arranges transport, and the order records the carrier and tracking number against it. Dead2Deal does not run its own fleet, and we do not publish carrier partnerships we have not signed.',
  },
  {
    category: 'Logistics & Inspection',
    question: 'What happens if goods received do not match the declared condition?',
    answer: 'Raise a dispute from the order. You describe what arrived and what you expected, with photos or documents. The platform team reviews both sides, records a resolution on the order, and the payout follows that resolution: it is released, held or refunded according to what was decided. The order shows the dispute and its outcome.',
  },
  {
    category: 'Verification & Escrow',
    question: 'How does payment protection work?',
    answer: 'Buyers pay through the platform\u2019s payment gateway, and the order tracks the money\u2019s state from pending to secured to payout. The seller sees that payment is secured before dispatching. The buyer confirms delivery, and the payout is released after that; an open dispute holds it until the platform records a resolution. Every state change is on the order timeline.',
  },
  {
    category: 'Verification & Escrow',
    question: 'Are all sellers and buyers verified?',
    answer: 'Not automatically. A business submits its GSTIN and details, and the badge shows where that stands: format-checked and awaiting review is not the same as verified. Read the badge on the storefront before you trade, and treat an unverified account as one whose documents have not been reviewed yet.',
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
              aria-label="Search the help articles"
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
