import React from 'react';
import { Link } from 'react-router-dom';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './LegalPage.module.css';
import LegalPlaceholderNotice from '../../components/ui/LegalPlaceholderNotice';
import { usePageMeta } from '../../hooks/usePageMeta';
import { POLICIES } from '../../content/policies';
import { CONTACT, mailto } from '../../config/contact';

/**
 * One layout for the policy pages that are not the terms or the privacy policy.
 *
 * The wording lives in src/content/policies.js behind the same placeholder flag as the legal
 * pages, so the client replaces text in one place and the notice disappears with it.
 */
export default function PolicyPage({ slug }) {
  const policy = POLICIES[slug];

  usePageMeta({
    title: policy ? `${policy.title} | Dead2Deal` : 'Dead2Deal',
    description: policy ? `${policy.title} for the Dead2Deal platform. Draft wording, published for review before the platform opens to trade.` : undefined,
  });

  if (!policy) {
    return (
      <div className={styles.page}>
        <PublicNavbar />
        <section className={styles.hero}>
          <div className={styles.container}>
            <h1 className={styles.title}>Policy not found</h1>
            <p className={styles.subtitle}>
              That policy is not published. <Link to="/contact">Contact the team</Link> if you need it.
            </p>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PublicNavbar />

      <section className={styles.hero}>
        <div className={styles.container}>
          <span className={styles.eyebrow}>{policy.eyebrow}</span>
          <h1 className={styles.title}>{policy.title}</h1>
          <p className={styles.subtitle}>{policy.subtitle}</p>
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
                {policy.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.heading}</a>
                  </li>
                ))}
              </ul>
            </aside>

            <div className={styles.textBody}>
              {policy.intro && (
                <div className={styles.sectionBlock}>
                  <p>{policy.intro}</p>
                </div>
              )}
              {policy.sections.map((section) => (
                <div key={section.id} id={section.id} className={styles.sectionBlock}>
                  <h2>{section.heading}</h2>
                  {section.body.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              ))}

              <div className={styles.sectionBlock}>
                <h2>Questions</h2>
                <p>
                  Write to <a href={mailto(policy.title)}>{CONTACT.email}</a>. See also the{' '}
                  <Link to="/terms">Terms of Service</Link>, the <Link to="/privacy">Privacy Policy</Link> and the{' '}
                  <Link to="/refund-policy">Refund and Cancellation Policy</Link>.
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
