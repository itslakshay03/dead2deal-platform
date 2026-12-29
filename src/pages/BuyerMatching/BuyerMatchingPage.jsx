import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Package, TrendingUp, ShieldAlert, ArrowRight } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getInventory } from '../../services/inventoryService';
import { mapApiInventoryItem } from '../../data/inventory';
import { getListingIntelligence } from '../../services/intelligenceService';
import styles from './BuyerMatching.module.css';

/* ── helpers ── */
const fmtPrice = (n) => (n == null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`);
const scoreColor = (score) => (score >= 70 ? '#059669' : score >= 45 ? '#d97706' : '#9ca3af');

function MatchScoreRing({ score }) {
  return (
    <div className={styles.matchScore}>
      <span className={styles.matchScoreNum} style={{ color: scoreColor(score) }}>{score}%</span>
      <span className={styles.matchScoreLabel}>Commercial<br />Match</span>
    </div>
  );
}

function FactorBars({ factors }) {
  return (
    <div className={styles.factorBars}>
      {Object.entries(factors).map(([key, factor]) => (
        <div className={styles.factorItem} key={key} title={factor.detail}>
          <span className={styles.factorLabel}>{key.slice(0, 3)}</span>
          <div className={styles.factorBarOuter}>
            <div
              className={`${styles.factorBarInner} ${factor.label === 'High' ? styles.factorHigh : factor.label === 'Medium' ? styles.factorMedium : styles.factorLow}`}
              style={{ width: `${factor.score}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BuyerMatchingPage() {
  const [inventory, setInventory] = useState([]);
  const [selectedInvId, setSelectedInvId] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('match');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Listings come from the API, so this screen only ever scores real inventory.
  useEffect(() => {
    let mounted = true;
    getInventory({ limit: 100 })
      .then((res) => {
        if (!mounted) return;
        const items = (res.items || []).map(mapApiInventoryItem);
        setInventory(items);
        if (items.length > 0) setSelectedInvId((current) => current || items[0].id);
      })
      .catch((err) => { if (mounted) setError(err.message || 'Your listings could not be loaded.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const selectedInv = useMemo(
    () => inventory.find((item) => item.id === selectedInvId) || null,
    [inventory, selectedInvId]
  );

  const loadIntelligence = useCallback(async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await getListingIntelligence(id);
      setData(res);
    } catch (err) {
      setError(err.message || 'Matching could not be computed for this listing.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadIntelligence(selectedInvId); }, [selectedInvId, loadIntelligence]);

  const matches = data?.matches?.buyers || [];
  const intelligence = data?.intelligence || null;

  const displayedMatches = useMemo(() => {
    let list = [...matches];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((m) =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.company || '').toLowerCase().includes(q) ||
        (m.city || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'match') list.sort((a, b) => b.score - a.score);
    if (sortBy === 'loc') list.sort((a, b) => b.factors.location.score - a.factors.location.score);
    if (sortBy === 'demand') list.sort((a, b) => b.factors.demand.score - a.factors.demand.score);
    return list;
  }, [matches, search, sortBy]);

  return (
    <DashboardLayout>
      <div className={styles.pageContent}>
        <div className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <h1 className={styles.pageTitle}>Buyer Matching</h1>
            <p className={styles.pageSubtitle}>
              Which buyers are likely to buy this lot, scored from their real enquiries and orders.
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14 }}>
            {error}
          </div>
        )}

        {!loading && inventory.length === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}><Package size={28} /></div>
            <h3 className={styles.emptyTitle}>No listings yet</h3>
            <p className={styles.emptyText}>Add a listing and this screen will match it against real buyers.</p>
            <Link to="/inventory/new" className={styles.emptyBtn}>Add inventory</Link>
          </div>
        )}

        {selectedInv && (
          <>
            <div className={styles.controlsRow}>
              <div className={styles.inventoryContext}>
                <div className={styles.inventoryInfo}>
                  <p className={styles.inventoryName}>{selectedInv.title}</p>
                  <p className={styles.inventorySku}>{selectedInv.sku || 'No SKU'}</p>
                </div>
                <div className={styles.inventoryMeta}>
                  <div className={styles.inventoryMetaItem}>
                    <span className={styles.inventoryMetaLabel}>Available</span>
                    <span className={styles.inventoryMetaValue}>{selectedInv.quantity} {selectedInv.unit}</span>
                  </div>
                  <div className={styles.inventoryMetaItem}>
                    <span className={styles.inventoryMetaLabel}>Asking</span>
                    <span className={styles.inventoryMetaValue}>{fmtPrice(selectedInv.pricePerUnit)}</span>
                  </div>
                </div>
              </div>

              <select
                className={styles.filterSelect}
                value={selectedInvId}
                onChange={(e) => setSelectedInvId(e.target.value)}
                aria-label="Select inventory listing"
              >
                {inventory.map((item) => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
              </select>
            </div>

            {intelligence && (
              <div className={styles.summaryRow}>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Buyers Considered</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueBlue}`}>{data.matches.basedOn.buyersConsidered}</p>
                  <p className={styles.summarySub}>{data.matches.basedOn.buyersWithHistory} with history in this category</p>
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Matched Buyers</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueGreen}`}>{matches.length}</p>
                  <p className={styles.summarySub}>Scoring 35% or higher</p>
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Enquiries on this lot</p>
                  <p className={`${styles.summaryValue} ${styles.summaryValueAmber}`}>{intelligence.demand.enquiries}</p>
                  <p className={styles.summarySub}>{intelligence.demand.enquiriesLast30Days} in the last 30 days</p>
                </div>
                <div className={styles.summaryCard}>
                  <p className={styles.summaryLabel}>Dead-stock risk</p>
                  <p className={`${styles.summaryValue} ${intelligence.deadStockRisk === 'High' ? styles.summaryValueAmber : styles.summaryValueGreen}`}>
                    {intelligence.deadStockRisk}
                  </p>
                  <p className={styles.summarySub}>Listed {intelligence.ageInDays} days ago</p>
                </div>
              </div>
            )}

            {intelligence && (
              <div className={styles.panel} style={{ marginBottom: 20 }}>
                <h2 className={styles.panelTitle}>Why this listing scores the way it does</h2>
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: '#374151', fontSize: 14, lineHeight: 1.7 }}>
                  {intelligence.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                  {intelligence.suggestedPriceBand.low != null && (
                    <li>
                      Comparable listings in {selectedInv.category} ask {fmtPrice(intelligence.suggestedPriceBand.low)} to {fmtPrice(intelligence.suggestedPriceBand.high)}
                      {' '}({intelligence.suggestedPriceBand.comparableCount} listings).
                    </li>
                  )}
                </ul>
              </div>
            )}

            <div className={styles.controlsRow}>
              <div className={styles.searchWrap}>
                <Search size={16} className={styles.searchIcon} />
                <input
                  className={styles.searchInput}
                  placeholder="Search buyer, company or city"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search matched buyers"
                />
              </div>
              <select className={styles.sortSelect} value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort matches">
                <option value="match">Best match</option>
                <option value="demand">Most active</option>
                <option value="loc">Closest</option>
              </select>
            </div>

            {loading && <p className={styles.loadingText}>Scoring buyers from their real activity…</p>}

            {!loading && displayedMatches.length === 0 && (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}><TrendingUp size={28} /></div>
                <h3 className={styles.emptyTitle}>No buyers match this lot yet</h3>
                <p className={styles.emptyText}>
                  Matching uses real enquiries and orders. As buyers ask for {selectedInv.category}, they will appear here.
                </p>
              </div>
            )}

            <div className={styles.buyerGrid}>
              {displayedMatches.map((match) => (
                <div className={styles.buyerCard} key={match.buyerId}>
                  <div className={styles.buyerCardHeader}>
                    <div className={styles.buyerAvatarRow}>
                      <div className={styles.buyerAvatar}>{(match.company || match.name || '?').slice(0, 1).toUpperCase()}</div>
                      <div>
                        <p className={styles.buyerName}>{match.company || match.name}</p>
                        <p className={styles.buyerIndustry}>
                          {match.city ? <><MapPin size={11} /> {match.city}</> : 'Location not shared'}
                        </p>
                      </div>
                    </div>
                    <MatchScoreRing score={match.score} />
                  </div>

                  <FactorBars factors={match.factors} />

                  <div className={styles.whyMatch}>
                    {Object.values(match.factors).map((factor) => (
                      <p key={factor.detail} className={styles.disclaimerNote} style={{ margin: '2px 0' }}>
                        {factor.detail}
                      </p>
                    ))}
                  </div>

                  <div className={styles.cardActions}>
                    <Link to={`/offers`} className={styles.btnView}>
                      View enquiries <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <p className={styles.disclaimerNote} style={{ marginTop: 16 }}>
              <ShieldAlert size={12} /> Scores use each buyer&apos;s own enquiries, orders and company location. Weights:
              category {Math.round(data?.matches?.basedOn?.weights?.category * 100 || 30)}%, quantity 20%, price 20%, location 15%, recent activity 15%.
            </p>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
