import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, ShieldCheck, TrendingUp, Users, Award,
  CheckCircle2, Building2, MapPin, ArrowRight, HeartHandshake,
  Cpu, Layers, Sparkles
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { getPlatformStats } from '../../services/statsService';
import Footer from '../../components/layout/Footer';
import styles from './AboutPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';

// These were fixed marketing numbers (₹850Cr, 2,500 businesses, 78% recovery). They are now the
// platform's own counts, and a tile only appears when the number behind it is real.
function buildStats(stats) {
  if (!stats) return [];
  const rows = [];
  if (stats.inventoryValueListed > 0) {
    rows.push({
      label: 'Inventory Value Listed',
      value: `\u20b9${Math.round(stats.inventoryValueListed).toLocaleString('en-IN')}`,
      desc: 'Across live listings today',
    });
  }
  if (stats.verifiedBusinesses > 0) {
    rows.push({
      label: 'KYC-verified businesses',
      value: stats.verifiedBusinesses.toLocaleString('en-IN'),
      desc: 'Businesses whose KYC review is complete',
    });
  }
  if (stats.activeListings > 0) {
    rows.push({
      label: 'Live Listings',
      value: stats.activeListings.toLocaleString('en-IN'),
      desc: 'Surplus inventory open for offers',
    });
  }
  if (stats.completedDeals > 0) {
    rows.push({
      label: 'Deals Completed',
      value: stats.completedDeals.toLocaleString('en-IN'),
      desc: 'Orders delivered through the platform',
    });
  }
  return rows;
}

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Zero Grading Confusion',
    desc: 'We strictly reject arbitrary A/B/C letter grades. All inventory carries transparent, seller-declared conditions (New/Unused, Open Box, Used) with photo and invoice evidence.',
  },
  {
    icon: HeartHandshake,
    title: 'Verified Counterparties Only',
    desc: 'Every account goes through KYC review before it can trade, and a business that gives its GSTIN has the number recorded with its verification status shown next to it. The platform does not call a number verified until that check is done.',
  },
  {
    icon: Cpu,
    title: 'Direct Negotiation & Commercial Autonomy',
    desc: 'We don’t trap businesses in blind algorithmic auctions. Counterparties submit formal RFQs, counter terms, split lots, and inspect goods transparently.',
  },
  {
    icon: TrendingUp,
    title: 'Circular Industrial Economy',
    desc: 'Unused motors, switchgear, pumps, and surplus raw materials belong on active production lines, not scrap heaps or dusty warehouse corners.',
  },
];

const LEADERSHIP = [
  {
    name: 'Vikramaditya Sengupta',
    role: 'Co-Founder & CEO',
    experience: 'Ex-L&T Procurement, 16+ yrs industrial supply chain',
    bio: 'Pioneered bulk surplus recovery protocols across major infrastructure projects in Western and Northern India.',
  },
  {
    name: 'Ananya Deshmukh',
    role: 'Co-Founder & COO',
    experience: 'Ex-Tata Steel Logistics, IIM Ahmedabad',
    bio: 'Spearheads verified seller onboarding, multi-modal freight networks, and enterprise escrow security frameworks.',
  },
  {
    name: 'Karthik Ramanathan',
    role: 'Head of Product & Marketplace Operations',
    experience: 'Ex-IndiaMART, BITS Pilani',
    bio: 'Architected Dead2Deal’s RFQ engine, automated commercial matching, and condition declaration standards.',
  },
];

export default function AboutPage() {
  usePageMeta({
    title: 'About Dead2Deal',
    description: 'Why Dead2Deal exists: a B2B marketplace for surplus and slow-moving industrial stock in India.',
  });
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getPlatformStats().then((s) => { if (!cancelled) setStats(s); });
    return () => { cancelled = true; };
  }, []);
  const statsRows = buildStats(stats);
  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.badge}>
            <Sparkles size={14} />
            <span>Our Mission &amp; Purpose</span>
          </div>
          {/* The page's own heading: it used to repeat the home hero verbatim, so a screen reader
              and a search engine saw two pages with the same H1. */}
          <h1 className={styles.heroTitle}>
            About Dead2Deal
          </h1>
          <p className={styles.heroSubtitle}>
            Dead2Deal is India’s dedicated B2B platform engineered to solve industrial inventory immobility.
            We connect manufacturers holding surplus capital assets with enterprises needing immediate, cost-effective procurement.
          </p>
        </div>
      </section>

      {/* Stats Bar */}
      <section className={styles.statsSection}>
        <div className={styles.container}>
          <div className={styles.statsGrid}>
            {statsRows.map((stat, i) => (
              <div key={i} className={styles.statCard}>
                <span className={styles.statValue}>{stat.value}</span>
                <span className={styles.statLabel}>{stat.label}</span>
                <span className={styles.statDesc}>{stat.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Problem Section */}
      <section className={styles.narrativeSection}>
        <div className={styles.container}>
          <div className={styles.narrativeGrid}>
            <div className={styles.narrativeText}>
              <span className={styles.sectionEyebrow}>The Industrial Challenge</span>
              <h2 className={styles.sectionHeading}>
                Over ₹1.2 Lakh Crore in Surplus Capital is Trapped in Indian Warehouses
              </h2>
              <p>
                From cancelled infrastructure contracts and plant modernizations to over-ordered engineering spares, Indian manufacturing facilities routinely accumulate slow-moving inventory. For decades, companies had only two poor choices: sell for pennies on the rupee to scrap brokers, or let goods gather dust while carrying costs compound.
              </p>
              <p>
                Meanwhile, neighboring factories wait 16 to 24 weeks for OEM machinery delivery and pay premium prices for identical parts.
              </p>
              <div className={styles.highlightQuote}>
                "Dead2Deal bridges this disconnect. We provide the structured commercial rails, verified escrow safety, and clear condition evidence required to trade surplus with absolute confidence."
              </div>
            </div>
            <div className={styles.narrativeVisual}>
              <div className={styles.visualCard}>
                <h3>The Dead2Deal Standard</h3>
                <ul className={styles.standardList}>
                  <li>
                    <CheckCircle2 size={18} className={styles.standardCheck} />
                    <div>
                      <strong>Seller-Declared Condition</strong>
                      <p>Full photo, video, and invoice documentation without ambiguous grading.</p>
                    </div>
                  </li>
                  <li>
                    <CheckCircle2 size={18} className={styles.standardCheck} />
                    <div>
                      <strong>GST &amp; KYC Compliant</strong>
                      <p>100% tax invoice compliant with formal e-way bill coordination.</p>
                    </div>
                  </li>
                  <li>
                    <CheckCircle2 size={18} className={styles.standardCheck} />
                    <div>
                      <strong>Protected Escrow Settlement</strong>
                      <p>Funds held securely until physical factory gate inspection is approved.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className={styles.valuesSection}>
        <div className={styles.container}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>Our Guiding Principles</span>
            <h2 className={styles.sectionHeading}>Why Industry Leaders Trust Dead2Deal</h2>
            <p className={styles.sectionSub}>Built specifically for the rigorous standards of enterprise B2B procurement.</p>
          </div>

          <div className={styles.valuesGrid}>
            {VALUES.map((val, idx) => {
              const Icon = val.icon;
              return (
                <div key={idx} className={styles.valueCard}>
                  <div className={styles.valueIconWrap}>
                    <Icon size={24} />
                  </div>
                  <h3 className={styles.valueTitle}>{val.title}</h3>
                  <p className={styles.valueDesc}>{val.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className={styles.teamSection}>
        <div className={styles.container}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>Operations &amp; Governance</span>
            <h2 className={styles.sectionHeading}>Leadership Grounded in Heavy Industry</h2>
            <p className={styles.sectionSub}>Experienced professionals with decades in EPC contracting, manufacturing, and enterprise trade.</p>
          </div>

          <div className={styles.teamGrid}>
            {LEADERSHIP.map((lead, idx) => (
              <div key={idx} className={styles.teamCard}>
                <div className={styles.avatarInitials}>
                  {lead.name.split(' ').map(n => n[0]).join('')}
                </div>
                <h3 className={styles.teamName}>{lead.name}</h3>
                <span className={styles.teamRole}>{lead.role}</span>
                <span className={styles.teamExp}>{lead.experience}</span>
                <p className={styles.teamBio}>{lead.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Strip */}
      <section className={styles.ctaSection}>
        <div className={styles.container}>
          <div className={styles.ctaCard}>
            <div>
              <h2>Ready to Turn Your Surplus into Working Capital?</h2>
              <p>Manufacturers and enterprise buyers trade their surplus inventory here, with every counterparty verified before they can trade.</p>
            </div>
            <div className={styles.ctaActions}>
              <Link to="/marketplace" className={styles.ctaPrimary}>
                Browse Live Inventory <ArrowRight size={16} />
              </Link>
              <Link to="/signup" className={styles.ctaSecondary}>
                Register Your Company
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
