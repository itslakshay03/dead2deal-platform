import React from 'react';
import { Link } from 'react-router-dom';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './LegalPage.module.css';
import LegalPlaceholderNotice from '../../components/ui/LegalPlaceholderNotice';
import { usePageMeta } from '../../hooks/usePageMeta';
import { CONTACT, mailto } from '../../config/contact';

/**
 * Refund and cancellation policy.
 *
 * Like the terms and the privacy policy, this is placeholder wording written by the build team to
 * show the shape of the page. The client's own policy replaces it in src/content/legal.js, and the
 * notice disappears when PLACEHOLDER is set to false.
 */
export default function RefundPolicyPage() {
  usePageMeta({
    title: 'Refund and Cancellation Policy | Dead2Deal',
    description:
      "When an order can be cancelled, when money comes back, and how a dispute turns into a refund. Draft wording, published for review before the platform opens to trade.",
  });

  return (
    <div className={styles.page}>
      <PublicNavbar />

      <section className={styles.hero}>
        <div className={styles.container}>
          <span className={styles.eyebrow}>Money &amp; Escrow</span>
          <h1 className={styles.title}>Refund and Cancellation Policy</h1>
          <p className={styles.subtitle}>
            Not dated and not yet in force. The wording on this page is a pre-launch draft and will be replaced by the published policy before the platform opens to trade.
          </p>
        </div>
      </section>

      <section className={styles.container || undefined} style={{ paddingTop: 8 }}>
        <LegalPlaceholderNotice />
      </section>

      <section className={styles.contentSection}>
        <div className={styles.container}>
          <div className={styles.legalLayout}>
            <aside className={styles.legalNav}>
              <h4>Contents</h4>
              <ul>
                <li><a href="#holding-money">1. Where the Money Sits</a></li>
                <li><a href="#cancelling-before-dispatch">2. Cancelling Before Dispatch</a></li>
                <li><a href="#refusing-delivery">3. Refusing a Delivery</a></li>
                <li><a href="#dispute-to-refund">4. From Dispute to Refund</a></li>
                <li><a href="#timelines">5. Timelines</a></li>
                <li><a href="#not-refundable">6. What Is Not Refundable</a></li>
                <li><a href="#how-to-ask">7. How to Ask</a></li>
              </ul>
            </aside>

            <div className={styles.textBody}>
              <div id="holding-money" className={styles.sectionBlock}>
                <h2>1. Where the Money Sits</h2>
                <p>
                  A buyer's payment is held by the platform and is not paid to the seller until the
                  buyer confirms delivery. Until that confirmation the money can be returned to the
                  buyer; after it, a refund is a dispute decision rather than a cancellation.
                </p>
              </div>

              <div id="cancelling-before-dispatch" className={styles.sectionBlock}>
                <h2>2. Cancelling Before Dispatch</h2>
                <p>
                  An order can be cancelled while the goods have not been dispatched. The held amount
                  is returned to the buyer in full, and the listing's quantity is put back on the
                  marketplace. Once a seller has recorded dispatch, cancellation becomes a dispute.
                </p>
              </div>

              <div id="refusing-delivery" className={styles.sectionBlock}>
                <h2>3. Refusing a Delivery</h2>
                <p>
                  If goods arrive damaged, short, or materially different from the listing, the buyer
                  can refuse the delivery and raise a dispute from the order. Freight treatment in
                  that case is part of the dispute decision.
                </p>
              </div>

              <div id="dispute-to-refund" className={styles.sectionBlock}>
                <h2>4. From Dispute to Refund</h2>
                <p>
                  A dispute is reviewed by the platform team with both sides. The resolution recorded
                  on the order decides the money: released to the seller, held, or refunded to the
                  buyer. The order shows the dispute, its notes and its outcome.
                </p>
              </div>

              <div id="timelines" className={styles.sectionBlock}>
                <h2>5. Timelines</h2>
                <p>
                  A refund is issued to the original payment method once the resolution is recorded.
                  The time it takes to appear depends on the buyer's bank or card issuer. The exact
                  review window and refund timeline are set by the client's policy and are not fixed
                  in this draft.
                </p>
              </div>

              <div id="not-refundable" className={styles.sectionBlock}>
                <h2>6. What Is Not Refundable</h2>
                <p>
                  Platform fees on a completed order, and goods accepted at delivery and then
                  resold or altered, are not refundable. The client's policy sets the final list.
                </p>
              </div>

              <div id="how-to-ask" className={styles.sectionBlock}>
                <h2>7. How to Ask</h2>
                <p>
                  Raise a dispute from the order itself, or write to{' '}
                  <a href={mailto('Refund request')}>{CONTACT.email}</a> with the order number.
                  Disputes raised from the order carry the order, the listing and the parties
                  automatically.
                </p>
                <p>
                  See also the <Link to="/terms">Terms of Service</Link> and the{' '}
                  <Link to="/privacy">Privacy Policy</Link>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
