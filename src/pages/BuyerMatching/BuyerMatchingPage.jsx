import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, TrendingUp, TrendingDown, Minus, MapPin, Package,
  Users, BarChart3, ArrowRight, ShieldCheck, Filter,
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import {
  matchBuyersToInventory, getMarketIntelligence, getTargetSegments, getMatchingSummary,
} from '../../data/buyerMatching';
import { loadInventory } from '../../data/inventory';
import { BUYERS, BUYER_VERIFICATION } from '../../data/buyers';
import OfferModal from '../../components/ui/OfferModal';
import RFQModal from '../../components/ui/RFQModal';
import styles from './BuyerMatching.module.css';

/* ── helpers ── */
const fmtINR = n => n >= 100000 ? `₹${(n / 100000).toFixed(2)}L` : `₹${Number(n).toLocaleString('en-IN')}`;
const fmtPrice = n => `₹${Number(n).toLocaleString('en-IN')}`;

/* ── Loading sequence ── */
const LOADING_STEPS = [
  'Analyzing demand signals…',
  'Finding potential buyers…',
  'Computing commercial match scores…',
  'Preparing recommendations…',
];

/* ── Match score visual ── */
function MatchScoreRing({ score }) {
  const color = score >= 80 ? '#059669' : score >= 60 ? '#d97706' : '#9ca3af';
  return (
    <div className={styles.matchScore}>
      <span className={styles.matchScoreNum} style={{ color }}>{score}%</span>
      <span className={styles.matchScoreLabel}>Commercial<br/>Match</span>
    </div>
  );
}

/* ── Factor bar ── */
function FactorBars({ factors }) {
  return (
    <div className={styles.factorBars}>
      {Object.entries(factors).map(([key, f]) => (
        <div key={key} className={styles.factorItem}>
          <span className={styles.factorLabel}>{key.slice(0,3)}</span>
          <div className={styles.factorBarOuter}>
            <div
              className={`${styles.factorBarInner} ${f.label === 'High' ? styles.factorHigh : f.label === 'Medium' ? styles.factorMedium : styles.factorLow}`}
              style={{ width: `${f.score}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Demand bars widget ── */
function DemandBar({ label, score, color }) {
  return (
    <div className={styles.demandItem}>
      <div className={styles.demandLabelRow}>
        <span className={styles.demandLabel}>{label}</span>
        <span className={styles.demandScore}>{score}%</span>
      </div>
      <div className={styles.demandBarOuter}>
        <div className={styles.demandBarInner} style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function BuyerMatchingPage() {
  const [loading, setLoading]           = useState(true);
  const [loadingStep, setLoadingStep]   = useState(0);
  const [selectedInvId, setSelectedInvId] = useState('inv_001');
  const [search, setSearch]             = useState('');
  const [sortBy, setSortBy]             = useState('match');
  const [filterIndustry, setFilterIndustry] = useState('All');
  const [offerTarget, setOfferTarget]   = useState(null); // { buyer, product }
  const [rfqTarget, setRfqTarget]       = useState(null);

  // Load inventory list
  const inventory = useMemo(() => loadInventory(), []);
  const selectedInv = useMemo(() => inventory.find(i => i.id === selectedInvId) || inventory[0], [inventory, selectedInvId]);

  // Mock loading sequence
  useEffect(() => {
    setLoading(true);
    setLoadingStep(0);
    let step = 0;
    const iv = setInterval(() => {
      step++;
      if (step >= LOADING_STEPS.length) {
        clearInterval(iv);
        setTimeout(() => setLoading(false), 300);
      } else {
        setLoadingStep(step);
      }
    }, 450);
    return () => clearInterval(iv);
  }, [selectedInvId]);

  // Compute matches
  const rawMatches = useMemo(() => {
    if (!selectedInv) return [];
    return matchBuyersToInventory(selectedInv);
  }, [selectedInv]);

  const intel   = useMemo(() => selectedInv ? getMarketIntelligence(selectedInv) : null, [selectedInv]);
  const segments = useMemo(() => selectedInv ? getTargetSegments(selectedInv) : [], [selectedInv]);
  const summary  = useMemo(() => selectedInv ? getMatchingSummary(selectedInv) : null, [selectedInv]);

  // Filter & sort
  const displayedMatches = useMemo(() => {
    let list = [...rawMatches];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(m =>
        m.buyer.company.toLowerCase().includes(q) ||
        m.buyer.industry.toLowerCase().includes(q) ||
        m.buyer.location.toLowerCase().includes(q)
      );
    }
    if (filterIndustry !== 'All') {
      list = list.filter(m => m.buyer.industry === filterIndustry);
    }
    if (sortBy === 'match') list.sort((a, b) => b.matchScore - a.matchScore);
    if (sortBy === 'demand') list.sort((a, b) => (b.buyer.demandLevel === 'High' ? 1 : 0) - (a.buyer.demandLevel === 'High' ? 1 : 0));
    if (sortBy === 'qty')    list.sort((a, b) => b.buyer.typicalQuantity.max - a.buyer.typicalQuantity.max);
    if (sortBy === 'loc')    list.sort((a, b) => b.factors.location.score - a.factors.location.score);
    return list;
  }, [rawMatches, search, sortBy, filterIndustry]);

  const industries = ['All', ...Array.from(new Set(BUYERS.map(b => b.industry)))];

  // Mock product for offer modal
  const mockProduct = selectedInv ? {
    id: selectedInv.id,
    title: selectedInv.title,
    images: selectedInv.photos?.length ? selectedInv.photos : ['https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80'],
    pricePerUnit: selectedInv.pricePerUnit,
    moq: selectedInv.moq || 1,
    condition: selectedInv.condition,
    quantity: selectedInv.quantity,
    sellerId: selectedInv.sellerId,
  } : null;

  const demandScores = intel?.demandScores || {};

  return (
    <DashboardLayout>
      <div className={styles.pageContent}>

        {/* ── Page header ── */}
        <div className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <h1 className={styles.pageTitle}>Buyer Matching</h1>
            <p className={styles.pageSubtitle}>
              Discover businesses that may be a strong commercial fit for your inventory.
            </p>
          </div>
          <select
            className={styles.filterSelect}
            value={selectedInvId}
            onChange={e => setSelectedInvId(e.target.value)}
            id="inventory-selector"
            title="Select inventory listing"
          >
            {inventory.map(inv => (
              <option key={inv.id} value={inv.id}>{inv.title}</option>
            ))}
          </select>
        </div>

        {/* ── Inventory context ── */}
        {selectedInv && (
          <div className={styles.inventoryContext}>
            <img
              src={selectedInv.photos?.[0] || 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=120&q=80'}
              alt={selectedInv.title}
              className={styles.inventoryThumb}
              onError={e => { e.target.src = 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=120&q=80'; }}
            />
            <div>
              <p className={styles.inventoryName}>{selectedInv.title}</p>
              <p className={styles.inventorySku}>{selectedInv.sku}</p>
            </div>
            <div className={styles.inventoryMeta}>
              <div className={styles.inventoryMetaItem}>
                <span className={styles.inventoryMetaLabel}>Available</span>
                <span className={styles.inventoryMetaValue}>{selectedInv.quantity?.toLocaleString('en-IN')} units</span>
              </div>
              <div className={styles.inventoryMetaItem}>
                <span className={styles.inventoryMetaLabel}>Condition</span>
                <span className={`${styles.condBadge}`}>
                  <ShieldCheck size={10} /> {selectedInv.condition}
                </span>
              </div>
              <div className={styles.inventoryMetaItem}>
                <span className={styles.inventoryMetaLabel}>Listed Price</span>
                <span className={styles.inventoryMetaValue}>{fmtPrice(selectedInv.pricePerUnit)} / unit</span>
              </div>
              <div className={styles.inventoryMetaItem}>
                <span className={styles.inventoryMetaLabel}>Inventory Age</span>
                <span className={styles.inventoryMetaValue}>{selectedInv.ageInDays} days</span>
              </div>
            </div>
          </div>
        )}

        {/* ── Loading state ── */}
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.loadingSpinner} />
            <p className={styles.loadingText}>{LOADING_STEPS[loadingStep]}</p>
            <p className={styles.disclaimerNote}>Demand Intelligence · Prototype matching logic</p>
          </div>
        ) : (
          <>
            {/* ── Summary cards ── */}
            {summary && (
              <div className={styles.summaryRow}>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Potential Buyers</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueBlue}`}>{summary.potentialBuyers}</p>
                  <p className={styles.summarySub}>Platform-wide buyer pool</p>
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>High-Fit Buyers</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{summary.highFitBuyers}</p>
                  <p className={styles.summarySub}>Commercial match ≥80%</p>
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Active Demand</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueAmber}`}>{summary.activeDemand}</p>
                  <p className={styles.summarySub}>Recent buyer signals</p>
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Demand Coverage</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{summary.demandCoverage}%</p>
                  <p className={styles.summarySub}>Estimated market fit</p>
                </div>
              </div>
            )}
            <p className={styles.disclaimerNote}>
              ⓘ Demand Intelligence is based on platform activity patterns and mock data. Not a real-time market feed.
            </p>

            {/* ── Market Demand Intelligence ── */}
            {intel && (
              <div className={styles.section}>
                <div>
                  <h2 className={styles.sectionTitle}><BarChart3 size={18} /> Market Demand Intelligence</h2>
                  <p className={styles.sectionSub}>Demand signals for {selectedInv?.category} — prototype analysis only.</p>
                </div>
                <div className={styles.twoCol}>
                  {/* Demand stats */}
                  <div className={styles.panel}>
                    <p className={styles.panelTitle}>Overall Demand</p>
                    <div className={styles.demandStatRow}>
                      <div className={styles.demandStat}>
                        <p className={styles.demandStatLabel}>Demand Level</p>
                        <span className={intel.demandLevel === 'High' ? styles.badgeHigh : intel.demandLevel === 'Medium' ? styles.badgeMed : styles.badgeLow}>
                          {intel.demandLevel}
                        </span>
                      </div>
                      <div className={styles.demandStat}>
                        <p className={styles.demandStatLabel}>Trend</p>
                        <span className={`${intel.demandTrend === 'Increasing' ? styles.badgeIncreasing : ''}`} style={{ fontSize: '0.85rem', fontWeight: 700, color: intel.demandTrend === 'Increasing' ? '#059669' : intel.demandTrend === 'Declining' ? '#dc2626' : '#6b7280' }}>
                          {intel.demandTrend === 'Increasing' ? '↑' : intel.demandTrend === 'Declining' ? '↓' : '→'} {intel.demandTrend}
                        </span>
                      </div>
                    </div>
                    <div className={styles.demandList}>
                      <DemandBar label="This Week's Activity" score={demandScores.thisWeek || 72} color="#059669" />
                      <DemandBar label="Industry Signal"       score={demandScores.industry  || 65} color="#0284c7" />
                      <DemandBar label="Geographic Demand"     score={demandScores.geography || 80} color="#7c3aed" />
                    </div>
                  </div>

                  {/* Relevant industries */}
                  <div className={styles.panel}>
                    <p className={styles.panelTitle}>Relevant Buyer Industries</p>
                    <div className={styles.industryList}>
                      {intel.relevantIndustries.map((ind, i) => (
                        <div key={ind} className={styles.industryItem}>
                          <span className={styles.industryIcon}>{i === 0 ? '🏭' : i === 1 ? '🏗️' : i === 2 ? '🛒' : '🔧'}</span>
                          <span className={styles.industryName}>{ind}</span>
                          <span className={`${styles.industryDemand} ${i < 2 ? styles.badgeHigh : styles.badgeMed}`}>
                            {i < 2 ? 'High' : 'Medium'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Geographic demand */}
                  <div className={styles.panel}>
                    <p className={styles.panelTitle}>Geographic Demand</p>
                    <div className={styles.geoGrid}>
                      {intel.geographicDemand.map(geo => (
                        <span key={geo} className={styles.geoTag}>
                          <span className={styles.geoDot} />
                          <MapPin size={11} /> {geo}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Summary */}
                  <div className={styles.panel}>
                    <p className={styles.panelTitle}>Demand Summary</p>
                    <div className={styles.demandStatRow}>
                      <div className={styles.demandStat}>
                        <p className={styles.demandStatLabel}>Demand Coverage</p>
                        <p className={`${styles.demandStatValue} ${styles.summaryValueGreen}`}>{intel.coveragePct}%</p>
                      </div>
                      <div className={styles.demandStat}>
                        <p className={styles.demandStatLabel}>Active Buyers</p>
                        <p className={styles.demandStatValue}>{summary?.potentialBuyers || 24}</p>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.72rem', color: 'var(--color-gray-400)', margin: 0 }}>
                      {intel.disclaimer}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ── Target Buyer Segments ── */}
            <div className={styles.section}>
              <div>
                <h2 className={styles.sectionTitle}><Users size={18} /> Target Buyer Segments</h2>
                <p className={styles.sectionSub}>Business categories showing demand compatibility with this inventory.</p>
              </div>
              <div className={styles.segmentGrid}>
                {segments.map(seg => (
                  <div key={seg.name} className={styles.segmentCard}>
                    <p className={styles.segmentName}>{seg.name}</p>
                    <div>
                      <div className={styles.segmentMatchBar}>
                        <div className={styles.segmentMatchFill} style={{ width: `${seg.match}%` }} />
                      </div>
                      <p className={styles.segmentMatchScore}>{seg.match}% commercial fit</p>
                    </div>
                    <div className={styles.segmentRows}>
                      <div className={styles.segmentRow}>
                        <span className={styles.segmentRowLabel}>Demand</span>
                        <span className={`${seg.demand === 'High' ? styles.badgeHigh : seg.demand === 'Medium' ? styles.badgeMed : styles.badgeLow}`}>{seg.demand}</span>
                      </div>
                      <div className={styles.segmentRow}>
                        <span className={styles.segmentRowLabel}>Typical Order</span>
                        <span className={styles.segmentRowValue}>{seg.typicalOrder}</span>
                      </div>
                      <div className={styles.segmentRow}>
                        <span className={styles.segmentRowLabel}>Price Sensitivity</span>
                        <span className={styles.segmentRowValue}>{seg.priceSensitivity}</span>
                      </div>
                      <div className={styles.segmentRow}>
                        <span className={styles.segmentRowLabel}>Best Channel</span>
                        <span className={`${styles.channelBadge}`}>{seg.channel}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Recommended Buyers ── */}
            <div className={styles.section}>
              <div>
                <h2 className={styles.sectionTitle}><Users size={18} /> Recommended Buyers</h2>
                <p className={styles.sectionSub}>Ranked by Commercial Match — based on category, quantity, price, location, and demand fit.</p>
              </div>

              {/* Controls */}
              <div className={styles.controlsRow}>
                <div className={styles.searchWrap}>
                  <Search size={15} className={styles.searchIcon} />
                  <input
                    id="buyer-search"
                    type="text"
                    className={styles.searchInput}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search buyers by company, industry or location…"
                  />
                </div>
                <select className={styles.filterSelect} value={filterIndustry} onChange={e => setFilterIndustry(e.target.value)} id="industry-filter">
                  {industries.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
                <select className={styles.sortSelect} value={sortBy} onChange={e => setSortBy(e.target.value)} id="sort-buyers">
                  <option value="match">Highest Match</option>
                  <option value="demand">Highest Demand</option>
                  <option value="loc">Closest Location</option>
                  <option value="qty">Largest Potential Order</option>
                </select>
              </div>

              {/* Buyer cards */}
              {displayedMatches.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>🔍</span>
                  <p className={styles.emptyTitle}>No strong buyer matches yet</p>
                  <p className={styles.emptyText}>
                    Try adjusting inventory quantity, pricing, or search criteria.
                  </p>
                  <button className={styles.emptyBtn} onClick={() => { setSearch(''); setFilterIndustry('All'); }}>
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className={styles.buyerGrid}>
                  {displayedMatches.map(({ buyer, matchScore, factors, reasons }) => (
                    <div key={buyer.id} className={styles.buyerCard}>
                      <div className={styles.buyerCardHeader}>
                        <div className={styles.buyerAvatarRow}>
                          <div className={styles.buyerAvatar} style={{ background: buyer.avatarColor }}>
                            {buyer.initials}
                          </div>
                          <div>
                            <p className={styles.buyerName}>{buyer.company}</p>
                            <p className={styles.buyerIndustry}>{buyer.industry}</p>
                          </div>
                        </div>
                        <MatchScoreRing score={matchScore} />
                      </div>

                      <div className={styles.buyerMeta}>
                        <div className={styles.buyerMetaRow}>
                          <MapPin size={12} />
                          <span>{buyer.location}</span>
                          {buyer.verification === BUYER_VERIFICATION.VERIFIED && (
                            <span className={styles.verifiedBadge}>
                              <ShieldCheck size={9} /> Verified
                            </span>
                          )}
                        </div>
                        <div className={styles.buyerMetaRow}>
                          <Package size={12} />
                          <span>Typical: {buyer.typicalQuantity.min}–{buyer.typicalQuantity.max} {buyer.typicalQuantity.unit}</span>
                        </div>
                        <div className={styles.buyerMetaRow}>
                          <TrendingUp size={12} style={{ color: '#059669' }} />
                          <span>Demand: <strong>{buyer.demandLevel}</strong> · {buyer.activeRFQs} active RFQs</span>
                        </div>
                      </div>

                      {/* Factor bars */}
                      <FactorBars factors={factors} />

                      {/* Why match */}
                      {reasons[0] && (
                        <p className={styles.whyMatch}>"{reasons[0]}"</p>
                      )}

                      {/* Actions */}
                      <div className={styles.cardActions}>
                        <Link
                          to={`/buyer-matching/${buyer.id}`}
                          className={styles.btnView}
                          id={`view-buyer-${buyer.id}`}
                        >
                          View Buyer
                        </Link>
                        <button
                          className={styles.btnOffer}
                          onClick={() => setOfferTarget({ buyer, product: mockProduct })}
                          id={`send-offer-buyer-${buyer.id}`}
                        >
                          Send Offer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Offer modal */}
      {offerTarget?.product && (
        <OfferModal
          isOpen={!!offerTarget}
          onClose={() => setOfferTarget(null)}
          product={offerTarget.product}
        />
      )}

      {/* RFQ modal */}
      {rfqTarget?.product && (
        <RFQModal
          isOpen={!!rfqTarget}
          onClose={() => setRfqTarget(null)}
          product={rfqTarget.product}
        />
      )}
    </DashboardLayout>
  );
}
