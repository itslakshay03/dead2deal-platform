import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, ArrowRight, HelpCircle } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './LegalPage.module.css';
import LegalPlaceholderNotice from '../../components/ui/LegalPlaceholderNotice';
import { usePageMeta } from '../../hooks/usePageMeta';
import { CONTACT, mailto } from '../../config/contact';

export default function TermsPage() {
  usePageMeta({
    title: 'Terms of Service | Dead2Deal',
    description: "The terms that govern use of the Dead2Deal platform. Draft wording, published for review before the platform opens to trade.",
  });
  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Header */}
      <section className={styles.hero}>
        <div className={styles.container}>
          <span className={styles.eyebrow}>Legal Agreement</span>
          <h1 className={styles.title}>Terms of Service</h1>
          <p className={styles.subtitle}>
            Not dated and not yet in force. The wording on this page is a pre-launch draft and will be replaced by the published terms before the platform opens to trade.
          </p>
        </div>
      </section>

      <section className={styles.container || undefined} style={{ paddingTop: 8 }}>
        <LegalPlaceholderNotice />
      </section>

      {/* Content */}
      <section className={styles.contentSection}>
        <div className={styles.container}>
          <div className={styles.legalLayout}>

            {/* Sidebar nav */}
            <aside className={styles.legalNav}>
              <h4>Contents</h4>
              <ul>
                <li><a href="#platform-role">1. Platform Role &amp; Eligibility</a></li>
                <li><a href="#seller-terms">2. Seller Obligations &amp; Condition</a></li>
                <li><a href="#buyer-terms">3. Buyer Orders &amp; RFQs</a></li>
                <li><a href="#escrow-terms">4. Escrow, Payments &amp; Settlement</a></li>
                <li><a href="#inspection-terms">5. Delivery &amp; Inspection Window</a></li>
                <li><a href="#dispute-terms">6. Dispute Resolution &amp; Returns</a></li>
                <li><a href="#compliance-terms">7. GST, Invoicing &amp; Regulatory</a></li>
              </ul>
            </aside>

            {/* Main Text */}
            <div className={styles.textBody}>
              <div id="platform-role" className={styles.sectionBlock}>
                <h2>1. Platform Role &amp; Eligibility</h2>
                <p>
                  Dead2Deal (the platform; the operating legal entity's name is supplied by the client) provides a technology-enabled B2B marketplace facilitating the discovery, negotiation, and settlement of surplus, slow-moving, and excess business inventory between verified commercial entities.
                </p>
                <p>
                  Dead2Deal acts as an intermediary under Section 79 of the Information Technology Act, 2000. All users must be registered commercial businesses (Private Limited, Public Limited, LLP, Partnership, or Sole Proprietorship) with a valid Goods and Services Tax Identification Number (GSTIN) in India.
                </p>
              </div>

              <div id="seller-terms" className={styles.sectionBlock}>
                <h2>2. Seller Obligations &amp; Condition Declaration</h2>
                <p>
                  Sellers warrant and represent that:
                </p>
                <ul>
                  <li>They possess unencumbered legal title and right to sell all listed surplus inventory.</li>
                  <li>All inventory conditions are declared truthfully according to standard objective descriptors: <strong>New / Unused</strong>, <strong>Open Box</strong>, <strong>Used</strong>, or <strong>Refurbished</strong>. Dead2Deal does not use subjective letter grading codes.</li>
                  <li>Photographs, serial numbers, manufacture years, and technical specifications accurately depict the specific lots on offer.</li>
                  <li>Any intentional misrepresentation or concealment of material physical defects constitutes grounds for immediate suspension and escrow reimbursement.</li>
                </ul>
              </div>

              <div id="buyer-terms" className={styles.sectionBlock}>
                <h2>3. Buyer Orders, RFQs &amp; Commercial Intent</h2>
                <p>
                  Buyers submitting formal Requests for Quotation (RFQs) or confirming order purchases through the checkout flow commit to bona fide commercial transactions. Upon mutual acceptance of an offer or direct order confirmation, a legally binding commercial purchase contract is formed between Buyer and Seller.
                </p>
              </div>

              <div id="escrow-terms" className={styles.sectionBlock}>
                <h2>4. Escrow, Payments &amp; Settlement</h2>
                <p>
                  To eliminate default risk, Dead2Deal utilizes authorized banking escrow mechanisms. Buyers deposit transaction amounts (including applicable GST and agreed freight) into the designated escrow account. Funds are released to the Seller only upon verified delivery and expiry of the inspection window without unresolved dispute.
                </p>
              </div>

              <div id="inspection-terms" className={styles.sectionBlock}>
                <h2>5. Delivery &amp; Inspection Window</h2>
                <p>
                  Upon physical receipt of goods at the designated consignee location, the Buyer is granted an <strong>Inspection Period of 48 hours</strong> (unless mutually agreed otherwise in the offer terms) to verify item quantity, serial numbers, and declared condition against the dispatch challan and tax invoice.
                </p>
              </div>

              <div id="dispute-terms" className={styles.sectionBlock}>
                <h2>6. Dispute Resolution &amp; Returns</h2>
                <p>
                  In the event of physical damage during transit or material deviation from declared specifications, the Buyer must raise a formal dispute through the platform with photographic proof within the 48-hour inspection window. Dead2Deal’s trade arbitration desk will mediate return transport and prompt escrow fund return.
                </p>
              </div>

              <div id="compliance-terms" className={styles.sectionBlock}>
                <h2>7. GST, Invoicing &amp; Regulatory Compliance</h2>
                <p>
                  All transactions must be accompanied by valid GST Tax Invoices and statutory E-Way Bills generated by the dispatching Seller. Dead2Deal issues platform service fee invoices inclusive of applicable CGST/SGST/IGST.
                </p>
              </div>

              <div className={styles.legalFooterBox}>
                <h4>Questions regarding our commercial terms?</h4>
                <p>Contact our compliance desk at <a href={mailto('Compliance')}>{CONTACT.email}</a> or visit our <Link to="/contact">Contact Page</Link>.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
