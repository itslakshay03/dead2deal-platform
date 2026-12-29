import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Package, TrendingUp, ShieldCheck,
  CheckCircle2, Send, FileText, Layers, ChevronRight,
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getBuyerById, BUYER_VERIFICATION } from '../../data/buyers';
import { computeMatchScore, matchBuyersToInventory } from '../../data/buyerMatching';
import { loadInventory } from '../../data/inventory';
import OfferModal from '../../components/ui/OfferModal';
import RFQModal from '../../components/ui/RFQModal';
import styles from './BuyerDetail.module.css';

/* ── helpers ── */
const fmtPrice = n => `₹${Number(n).toLocaleString('en-IN')}`;

function FactorBar({ label, score }) {
  const color = score >= 80 ? '#059669' : score >= 55 ? '#d97706' : '#9ca3af';
  return (
    <div className={styles.factorRow}>
      <div className={styles.factorLabelRow}>
        <span className={styles.factorName}>{label}</span>
        <span className={styles.factorVal}>{score}%</span>
      </div>
      <div className={styles.factorBarOuter}>
        <div className={styles.factorBarInner} style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
}

export default function BuyerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [offerOpen, setOfferOpen] = useState(false);
  const [rfqOpen, setRfqOpen]     = useState(false);
  const [selInvId, setSelInvId]   = useState('inv_001');

  const buyer = useMemo(() => getBuyerById(id), [id]);
  const inventory = useMemo(() => loadInventory(), []);
  const selectedInv = useMemo(
    () => inventory.find(i => i.id === selInvId) || inventory[0],
    [inventory, selInvId]
  );

  const matchResult = useMemo(() => {
    if (!buyer || !selectedInv) return null;
    return computeMatchScore(selectedInv, buyer);
  }, [buyer, selectedInv]);

  if (!buyer) {
    return (
      <DashboardLayout>
        <div className={styles.notFound}>
          <span className={styles.notFoundIcon}>👤</span>
          <h2 className={styles.notFoundTitle}>Buyer Not Found</h2>
          <p className={styles.notFoundText}>This buyer profile does not exist or has been removed.</p>
          <Link to="/buyer-matching" className={styles.notFoundLink}>← Back to Buyer Matching</Link>
        </div>
      </DashboardLayout>
    );
  }

  const mockProduct = selectedInv ? {
    id: selectedInv.id,
    title: selectedInv.title,
    images: selectedInv.photos?.length
      ? selectedInv.photos
      : ['https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80'],
    pricePerUnit: selectedInv.pricePerUnit,
    moq: selectedInv.moq || 1,
    condition: selectedInv.condition,
    quantity: selectedInv.quantity,
    seller: 'KSB India Pvt. Ltd.',
  } : null;

  const score = matchResult?.score ?? 0;
  const factors = matchResult?.factors ?? {};
  const reasons = matchResult?.reasons ?? [];

  const factorEntries = [
    { label: 'Category Fit', key: 'category' },
    { label: 'Quantity Fit', key: 'quantity' },
    { label: 'Price Fit',    key: 'price'    },
    { label: 'Location Fit', key: 'location' },
    { label: 'Demand Fit',   key: 'demand'   },
  ];

  return (
    <DashboardLayout>
      <div className={styles.pageContent}>

        {/* ── Back ── */}
        <div className={styles.backRow}>
          <Link to="/buyer-matching" className={styles.backBtn}>
            <ArrowLeft size={15} /> Back to Buyer Matching
          </Link>
        </div>

        {/* ── Inventory selector ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Matching against:
          </span>
          <select
            className={styles.panelTitle}
            style={{ border: '1.5px solid var(--color-gray-200)', borderRadius: 8, padding: '4px 10px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-navy-900)', background: 'var(--color-white)', cursor: 'pointer', textTransform: 'none', letterSpacing: 0 }}
            value={selInvId}
            onChange={e => setSelInvId(e.target.value)}
            id="buyer-detail-inventory-selector"
          >
            {inventory.map(inv => (
              <option key={inv.id} value={inv.id}>{inv.title}</option>
            ))}
          </select>
        </div>

        {/* ── Header card ── */}
        <div className={styles.headerCard}>
          <div className={styles.avatarBlock}>
            <div className={styles.avatar} style={{ background: buyer.avatarColor }}>
              {buyer.initials}
            </div>
            <div>
              <h1 className={styles.companyName}>{buyer.company}</h1>
              <div className={styles.companyMeta}>
                {buyer.verification === BUYER_VERIFICATION.VERIFIED && (
                  <span className={styles.verifiedBadge}>
                    <ShieldCheck size={11} /> Business Verified
                  </span>
                )}
                <span className={styles.metaBadge}><MapPin size={12} /> {buyer.location}</span>
                <span className={styles.metaBadge}><Package size={12} /> {buyer.industry}</span>
                <span className={styles.metaBadge}>Member since {buyer.memberSince}</span>
              </div>
            </div>
          </div>
          <div className={styles.headerActions}>
            <div className={styles.matchScoreBlock}>
              <span className={styles.matchNum}>{score}%</span>
              <span className={styles.matchSub}>Commercial<br/>Match</span>
            </div>
          </div>
        </div>

        {/* ── 2-col: profile + demand ── */}
        <div className={styles.twoCol}>

          {/* Buyer profile */}
          <div className={styles.panel}>
            <p className={styles.panelTitle}>Buyer Profile</p>
            <div className={styles.profileRows}>
              <div className={styles.profileRow}>
                <MapPin size={14} className={styles.profileRowIcon} />
                <div>
                  <p className={styles.profileRowLabel}>Location</p>
                  <p className={styles.profileRowValue}>{buyer.location}</p>
                </div>
              </div>
              <div className={styles.profileRow}>
                <Package size={14} className={styles.profileRowIcon} />
                <div>
                  <p className={styles.profileRowLabel}>Industry</p>
                  <p className={styles.profileRowValue}>{buyer.industry}</p>
                </div>
              </div>
              <div className={styles.profileRow}>
                <TrendingUp size={14} className={styles.profileRowIcon} />
                <div>
                  <p className={styles.profileRowLabel}>Active Demand</p>
                  <p className={styles.profileRowValue}>{buyer.demandLevel} demand · {buyer.activeRFQs} active RFQs</p>
                </div>
              </div>
              <div className={styles.profileRow}>
                <Package size={14} className={styles.profileRowIcon} />
                <div>
                  <p className={styles.profileRowLabel}>Typical Purchase Quantity</p>
                  <p className={styles.profileRowValue}>{buyer.typicalQuantity.min}–{buyer.typicalQuantity.max} {buyer.typicalQuantity.unit}</p>
                </div>
              </div>
              <div className={styles.profileRow}>
                <Layers size={14} className={styles.profileRowIcon} />
                <div>
                  <p className={styles.profileRowLabel}>Annual Purchase Volume</p>
                  <p className={styles.profileRowValue}>{buyer.annualPurchaseVolume}</p>
                </div>
              </div>
            </div>

            <div>
              <p className={styles.panelTitle} style={{ marginBottom: 8 }}>Preferred Categories</p>
              <div className={styles.tagList}>
                {buyer.demandCategories.map(c => (
                  <span key={c} className={styles.tag}>{c}</span>
                ))}
              </div>
            </div>

            <div>
              <p className={styles.panelTitle} style={{ marginBottom: 8 }}>Preferred Condition</p>
              <div className={styles.tagList}>
                {buyer.preferredConditions.map(c => (
                  <span key={c} className={`${styles.tag} ${styles.tagGreen}`}>{c}</span>
                ))}
              </div>
            </div>

            <div>
              <p className={styles.panelTitle} style={{ marginBottom: 8 }}>Recent Interests</p>
              <div className={styles.tagList}>
                {buyer.recentInterests.map(r => (
                  <span key={r} className={styles.tag}>{r}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Demand profile */}
          <div className={styles.panel}>
            <p className={styles.panelTitle}>Buyer Demand Profile</p>
            <div className={styles.demandGrid}>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Demand Category</p>
                <p className={styles.demandStatValue}>{buyer.demandCategories[0]}</p>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Demand Level</p>
                <span className={buyer.demandLevel === 'High' ? styles.badgeHigh : styles.badgeMed}>{buyer.demandLevel}</span>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Requested Quantity</p>
                <p className={styles.demandStatValue}>{buyer.typicalQuantity.min}–{buyer.typicalQuantity.max} {buyer.typicalQuantity.unit}</p>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Preferred Price</p>
                <p className={styles.demandStatValue}>
                  {fmtPrice(buyer.preferredPriceRange.min)}–{fmtPrice(buyer.preferredPriceRange.max)}
                </p>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Location Preference</p>
                <p className={styles.demandStatValue}>{buyer.locationPreference}</p>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Purchase Timeline</p>
                <p className={styles.demandStatValue}>{buyer.purchaseTimeline}</p>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Previous Deals</p>
                <p className={`${styles.demandStatValue} ${styles.statValueGreen}`}>{buyer.previousDeals}</p>
              </div>
              <div className={styles.demandStat}>
                <p className={styles.demandStatLabel}>Preferred Channels</p>
                <p className={styles.demandStatValue}>{buyer.preferredChannels.join(', ')}</p>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--color-gray-100)', paddingTop: 'var(--space-3)' }}>
              <p className={styles.panelTitle} style={{ marginBottom: 8 }}>About</p>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)', lineHeight: 1.5, margin: 0 }}>
                {buyer.about}
              </p>
            </div>

            {/* Stat strip */}
            <div className={styles.statGrid}>
              <div className={styles.statCard}>
                <p className={styles.statLabel}>Active RFQs</p>
                <p className={`${styles.statValue} ${styles.statValueGreen}`}>{buyer.activeRFQs}</p>
              </div>
              <div className={styles.statCard}>
                <p className={styles.statLabel}>Deals on Platform</p>
                <p className={styles.statValue}>{buyer.previousDeals}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Match explanation ── */}
        {matchResult && (
          <div className={styles.twoCol}>
            <div className={styles.matchExplanation}>
              <h2 className={styles.matchExplanationTitle}>
                <CheckCircle2 size={18} color="#059669" />
                Why this buyer matches
              </h2>
              <div className={styles.reasonList}>
                {reasons.length > 0 ? reasons.map((r, i) => (
                  <div key={i} className={styles.reasonItem}>
                    <CheckCircle2 size={14} className={styles.reasonCheck} />
                    <span>{r}</span>
                  </div>
                )) : (
                  <>
                    <div className={styles.reasonItem}><CheckCircle2 size={14} className={styles.reasonCheck} /><span>Same product category alignment detected</span></div>
                    <div className={styles.reasonItem}><CheckCircle2 size={14} className={styles.reasonCheck} /><span>Active demand for similar product types</span></div>
                    <div className={styles.reasonItem}><CheckCircle2 size={14} className={styles.reasonCheck} /><span>Compatible order size and lot preference</span></div>
                  </>
                )}
              </div>
              <p style={{ fontSize: '0.65rem', color: 'var(--color-gray-400)', fontStyle: 'italic', margin: 0 }}>
                Prototype matching logic — replace with ML/recommendation service in production.
              </p>
            </div>

            {/* Factor scores */}
            <div className={styles.panel}>
              <p className={styles.panelTitle}>Match Factor Breakdown</p>
              <div className={styles.factorRows}>
                {factorEntries.map(({ label, key }) => (
                  <FactorBar
                    key={key}
                    label={label}
                    score={factors[key]?.score ?? 0}
                  />
                ))}
              </div>
              <p style={{ fontSize: '0.65rem', color: 'var(--color-gray-400)', margin: 0 }}>
                Weighted: Category 30% · Quantity 20% · Price 20% · Location 15% · Demand 15%
              </p>
            </div>
          </div>
        )}

        {/* ── Action panel ── */}
        <div className={styles.actionPanel}>
          <div className={styles.actionPanelLeft}>
            <p className={styles.actionPanelTitle}>Ready to connect with {buyer.shortName || buyer.company}?</p>
            <p className={styles.actionPanelSub}>
              Send a direct offer or RFQ for <strong style={{ color: '#fff' }}>{selectedInv?.title}</strong>
            </p>
          </div>
          <div className={styles.actionBtns}>
            <button
              className={styles.btnOffer}
              onClick={() => setOfferOpen(true)}
              id="buyer-detail-send-offer"
              disabled={!mockProduct}
            >
              <Send size={14} /> Send Offer
            </button>
            <button
              className={styles.btnRFQ}
              onClick={() => setRfqOpen(true)}
              id="buyer-detail-send-rfq"
              disabled={!mockProduct}
            >
              <FileText size={14} /> Send RFQ
            </button>
            <Link to="/inventory" className={styles.btnInventory}>
              <Layers size={13} /> View Inventory
            </Link>
          </div>
        </div>

      </div>

      {/* Modals */}
      {mockProduct && (
        <>
          <OfferModal isOpen={offerOpen} onClose={() => setOfferOpen(false)} product={mockProduct} />
          <RFQModal   isOpen={rfqOpen}   onClose={() => setRfqOpen(false)}   product={mockProduct} />
        </>
      )}
    </DashboardLayout>
  );
}
