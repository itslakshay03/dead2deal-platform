import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, EyeOff, FileText, ArrowRight } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './LegalPage.module.css';
import LegalPlaceholderNotice from '../../components/ui/LegalPlaceholderNotice';
import { usePageMeta } from '../../hooks/usePageMeta';
import { CONTACT, mailto } from '../../config/contact';

export default function PrivacyPage() {
  usePageMeta({
    title: 'Privacy Policy | Dead2Deal',
    description: "What Dead2Deal collects, why, and how long it keeps it. Draft wording, published for review before the platform opens to trade.",
  });
  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Header */}
      <section className={styles.hero}>
        <div className={styles.container}>
          <span className={styles.eyebrow}>Data Protection &amp; Confidentiality</span>
          <h1 className={styles.title}>Privacy Policy</h1>
          <p className={styles.subtitle}>
            Not dated and not yet in force. The wording on this page is a pre-launch draft and will be replaced by the published policy before the platform opens to trade.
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
                <li><a href="#data-collection">1. Data We Collect</a></li>
                <li><a href="#data-use">2. How We Use Business Data</a></li>
                <li><a href="#commercial-confidentiality">3. Commercial Confidentiality</a></li>
                <li><a href="#sharing-counterparties">4. Counterparty Sharing</a></li>
                <li><a href="#data-security">5. Technical Security Standards</a></li>
                <li><a href="#grievance-officer">6. Grievance Officer Details</a></li>
              </ul>
            </aside>

            {/* Main Text */}
            <div className={styles.textBody}>
              <div id="data-collection" className={styles.sectionBlock}>
                <h2>1. Data We Collect</h2>
                <p>
                  To facilitate compliant domestic B2B trade, Dead2Deal collects information provided during company registration and transaction execution:
                </p>
                <ul>
                  <li><strong>Corporate Identity Data:</strong> Entity legal name, corporate identification number (CIN/LLPIN), registered office address, and GSTIN.</li>
                  <li><strong>Authorized Representative Details:</strong> Name, professional work email, direct mobile contact, and designation.</li>
                  <li><strong>Inventory Data:</strong> Product descriptions, batch numbers, manufacturer details, storage facility locations, and condition disclosures.</li>
                  <li><strong>Commercial Records:</strong> Proforma invoices, purchase orders, delivery challans, and payment settlement confirmations.</li>
                </ul>
              </div>

              <div id="data-use" className={styles.sectionBlock}>
                <h2>2. How We Use Business Data</h2>
                <p>
                  We utilize collected information strictly to:
                </p>
                <ul>
                  <li>Verify corporate credentials and ensure active GST compliance.</li>
                  <li>Facilitate RFQ submission, counter-offers, order fulfillment, and delivery milestone notifications.</li>
                  <li>Calculate domestic freight quotes and generate E-Way bill coordination documentation.</li>
                  <li>Maintain secure settlement logs for statutory tax and banking escrow audits.</li>
                </ul>
              </div>

              <div id="commercial-confidentiality" className={styles.sectionBlock}>
                <h2>3. Commercial Confidentiality of Surplus Pricing</h2>
                <p>
                  We recognize that surplus inventory liquidation can be commercially sensitive. We strictly maintain the confidentiality of private negotiated discounts, seller floor pricing, and balance sheet inventory valuations. We do not sell your commercial data to third-party brokers.
                </p>
              </div>

              <div id="sharing-counterparties" className={styles.sectionBlock}>
                <h2>4. Sharing with Counterparties &amp; Logistics Partners</h2>
                <p>
                  Your corporate contact and dispatch details are disclosed to a counterparty only upon mutual agreement to a formal offer or purchase order. For deliveries, verified third-party freight partners (e.g. V-Trans, TCI) receive pickup yard addresses and consignee contact details solely for physical transport fulfillment.
                </p>
              </div>

              <div id="data-security" className={styles.sectionBlock}>
                <h2>5. Technical Security Standards</h2>
                <p>
                  Dead2Deal employs industry-standard 256-bit TLS encryption in transit and AES-256 encryption at rest. Server infrastructure resides in secure data centers compliant with ISO 27001 standards within the territory of India in accordance with applicable data localization mandates.
                </p>
              </div>

              <div id="grievance-officer" className={styles.sectionBlock}>
                <h2>6. Grievance Officer Details</h2>
                <p>
                  In accordance with the Information Technology Act, 2000 and Digital Personal Data Protection Act, the details of our designated Grievance Officer are:
                </p>
                <div className={styles.officerBox}>
                  Grievance &amp; Compliance Officer, Dead2Deal Technologies Pvt. Ltd.<br />
                  Email: <a href={mailto('Grievance')}>{CONTACT.email}</a><br />
                  Every grievance sent here is logged and answered on business days. The officer's name
                  and postal address are published here once the registered entity details are final.
                </div>
              </div>

              <div className={styles.legalFooterBox}>
                <h4>Need more information?</h4>
                <p>Review our <Link to="/terms">Terms of Service</Link> or reach our operations team via the <Link to="/contact">Contact Page</Link>.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
