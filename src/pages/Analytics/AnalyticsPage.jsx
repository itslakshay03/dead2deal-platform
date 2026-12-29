import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3, TrendingUp, TrendingDown, Download, ArrowRight,
  Target, Clock, Package, IndianRupee, ShieldCheck, Zap,
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import {
  getRecoveryKPIs, getRecoveryTrend, RECOVERY_FUNNEL, CATEGORY_RECOVERY,
  CHANNEL_RECOVERY, BUYER_SEGMENT_RECOVERY, RECOVERY_TIME, AGEING_RECOVERY,
  RECOVERY_INSIGHTS, RECOVERY_OPPORTUNITIES, RECENT_RECOVERED,
  BENCHMARK, DATE_RANGES, ANALYTICS_DISCLAIMER, fmtL, fmtINR, fmtK,
} from '../../data/analytics';
import styles from './Analytics.module.css';

/* ── Trend value chart (pure CSS bars) ────────────────────────────── */
function TrendChart({ data }) {
  const maxVal = Math.max(...data.flatMap(d => [d.listed, d.sold, d.recovered]));
  return (
    <div className={styles.chartArea}>
      <div className={styles.chartBars}>
        {data.map((d, i) => (
          <div key={i} className={styles.chartBar}>
            <div className={styles.barStack}>
              <div
                className={styles.barSeg}
                style={{ height: `${(d.listed    / maxVal) * 100}%`, background: '#bfdbfe', minHeight: 4 }}
                title={`Listed: ${fmtL(d.listed)}`}
              />
              <div
                className={styles.barSeg}
                style={{ height: `${(d.sold      / maxVal) * 100}%`, background: '#059669', minHeight: 4 }}
                title={`Sold: ${fmtL(d.sold)}`}
              />
              <div
                className={styles.barSeg}
                style={{ height: `${(d.recovered / maxVal) * 100}%`, background: '#10b981', minHeight: 4 }}
                title={`Recovered: ${fmtL(d.recovered)}`}
              />
            </div>
            <span className={styles.barLabel}>{d.month}</span>
          </div>
        ))}
      </div>
      <div className={styles.chartLegend}>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: '#bfdbfe' }} />Listed</span>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: '#059669' }} />Sold</span>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: '#10b981' }} />Recovered</span>
      </div>
    </div>
  );
}

/* ── Recovery Rate gauge ───────────────────────────────────────────── */
function RecoveryGauge({ rate }) {
  return (
    <div className={styles.gaugeSection}>
      <div className={styles.gaugeHeader}>
        <div>
          <div className={styles.gaugeScore}>{rate}%</div>
          <div className={styles.gaugeSubtext}>Your recovery rate</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className={styles.gaugeDiff}>+{BENCHMARK.difference}pp above benchmark</span>
          <p style={{ fontSize: '0.6rem', color: 'var(--color-gray-400)', marginTop: 4, marginBottom: 0 }}>
            {BENCHMARK.label}
          </p>
        </div>
      </div>
      <div className={styles.gaugeBenchmarkRow}>
        <span className={styles.gaugeBenchmarkLabel}>0%</span>
        <span className={styles.gaugeBenchmarkLabel} style={{ color: '#dc2626' }}>
          Industry benchmark: {BENCHMARK.industryAvg}%
        </span>
        <span className={styles.gaugeBenchmarkLabel}>100%</span>
      </div>
      <div className={styles.gaugeBar}>
        <div className={styles.gaugeFill} style={{ width: `${rate}%` }} />
        <div className={styles.gaugeMarker} style={{ left: `${BENCHMARK.industryAvg}%` }}>
          <span className={styles.gaugeMarkerLabel}>{BENCHMARK.industryAvg}%</span>
        </div>
      </div>
    </div>
  );
}

/* ── Funnel ─────────────────────────────────────────────────────────── */
function Funnel() {
  const colors = ['#059669','#10b981','#34d399','#6ee7b7','#a7f3d0','#d1fae5','#ecfdf5'];
  return (
    <div className={styles.funnel}>
      {RECOVERY_FUNNEL.map((stage, i) => (
        <div key={stage.stage} className={styles.funnelStage}>
          {i > 0 && <div className={styles.funnelConnector} />}
          <div
            className={styles.funnelBar}
            style={{
              width: `${Math.max(40, stage.pct)}%`,
              background: colors[i] || '#059669',
              minWidth: 160,
              maxWidth: '100%',
            }}
          >
            <span className={styles.funnelStageName}>{stage.stage}</span>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span className={styles.funnelAmount}>{fmtL(stage.amount)}</span>
              <span className={styles.funnelPct}>{stage.pct}%</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Export modal ───────────────────────────────────────────────────── */
function ExportModal({ onClose }) {
  return (
    <div className={styles.exportOverlay} onClick={onClose}>
      <div className={styles.exportModal} onClick={e => e.stopPropagation()}>
        <span className={styles.exportModalIcon}>📊</span>
        <h2 className={styles.exportModalTitle}>Export Report</h2>
        <p className={styles.exportModalText}>
          Report export (PDF / Excel) will be available when the analytics service is connected. This is a prototype feature.
        </p>
        <button className={styles.exportModalClose} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────── */
export default function AnalyticsPage() {
  const [range, setRange]       = useState('6M');
  const [exportOpen, setExport] = useState(false);
  const navigate                = useNavigate();

  const kpis  = useMemo(() => getRecoveryKPIs(range), [range]);
  const trend = useMemo(() => getRecoveryTrend(range), [range]);

  const KPI_DEFS = [
    { key: 'totalInventoryValue', label: 'Total Inventory Value', cls: '',             icon: <Package size={13} /> },
    { key: 'deadStockValue',      label: 'Dead Stock Value',      cls: styles.kpiValueAmber, icon: <Zap size={13} /> },
    { key: 'valueRecovered',      label: 'Value Recovered',       cls: styles.kpiValueGreen, icon: <IndianRupee size={13} /> },
    { key: 'recoveryRate',        label: 'Recovery Rate',         cls: styles.kpiValueGreen, icon: <Target size={13} /> },
    { key: 'inventoryRecovered',  label: 'Units Recovered',       cls: styles.kpiValueBlue,  icon: <ShieldCheck size={13} /> },
    { key: 'avgRecoveryTime',     label: 'Avg Recovery Time',     cls: styles.kpiValuePurple,icon: <Clock size={13} /> },
    { key: 'dealsClosed',         label: 'Deals Closed',          cls: '',             icon: <BarChart3 size={13} /> },
  ];

  return (
    <DashboardLayout>
      <div className={styles.pageContent}>

        {/* ── Header ── */}
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.pageTitle}>Recovery Analytics</h1>
            <p className={styles.pageSubtitle}>
              Track how effectively your excess inventory is being converted into recovered value.
            </p>
          </div>
          <div className={styles.headerActions}>
            {/* Date range */}
            <div className={styles.filterBar}>
              {DATE_RANGES.map(r => (
                <button
                  key={r}
                  className={`${styles.rangeBtn} ${range === r ? styles.rangeBtnActive : ''}`}
                  onClick={() => setRange(r)}
                  id={`range-${r}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <button
              className={styles.exportBtn}
              onClick={() => setExport(true)}
              id="export-report-btn"
            >
              <Download size={14} /> Export Report
            </button>
          </div>
        </div>

        <p className={styles.disclaimer}>ⓘ {ANALYTICS_DISCLAIMER}</p>

        {/* ── KPI grid ── */}
        <div className={styles.kpiGrid}>
          {KPI_DEFS.map(({ key, label, cls, icon }) => {
            const kpi = kpis[key];
            if (!kpi) return null;
            return (
              <div key={key} className={styles.kpiCard} id={`kpi-${key}`}>
                <p className={styles.kpiLabel}>{label}</p>
                <p className={`${styles.kpiValue} ${cls}`}>{kpi.display}</p>
                <span className={`${styles.kpiTrend} ${kpi.trendUp ? styles.trendUp : styles.trendDown}`}>
                  {kpi.trendUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                  {kpi.trend}
                </span>
                <p className={styles.kpiSub}>vs previous period</p>
              </div>
            );
          })}
        </div>

        {/* ── Chart + Gauge ── */}
        <div className={styles.twoCol}>
          <div className={styles.panel}>
            <div className={styles.panelHdr}>
              <p className={styles.panelTitle}>Recovery Value Over Time</p>
              <span style={{ fontSize: '0.65rem', color: 'var(--color-gray-400)' }}>{range}</span>
            </div>
            <TrendChart data={trend} />
          </div>
          <div className={styles.panel}>
            <p className={styles.panelTitle}>Recovery Rate</p>
            <RecoveryGauge rate={kpis.recoveryRate.value} />
          </div>
        </div>

        {/* ── Funnel + Recovery Time ── */}
        <div className={styles.twoCol}>
          <div className={styles.panel}>
            <p className={styles.panelTitle}>Inventory Recovery Funnel</p>
            <p className={styles.disclaimer}>Prototype funnel — illustrative values only.</p>
            <Funnel />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            {/* Time stats */}
            <div className={styles.panel}>
              <p className={styles.panelTitle}>Time to Recovery</p>
              <div className={styles.timeStats}>
                <div className={styles.timeStat}>
                  <div className={styles.timeStatValue}>{RECOVERY_TIME.avg}</div>
                  <div className={styles.timeStatLabel}>Avg Days</div>
                </div>
                <div className={styles.timeStat}>
                  <div className={styles.timeStatValue} style={{ color: 'var(--color-emerald-600)' }}>{RECOVERY_TIME.fastest}</div>
                  <div className={styles.timeStatLabel}>Fastest</div>
                </div>
                <div className={styles.timeStat}>
                  <div className={styles.timeStatValue} style={{ color: '#dc2626' }}>{RECOVERY_TIME.slowest}</div>
                  <div className={styles.timeStatLabel}>Slowest</div>
                </div>
              </div>
              <div className={styles.distBars}>
                {RECOVERY_TIME.distribution.map(d => (
                  <div key={d.range} className={styles.distRow}>
                    <span className={styles.distLabel}>{d.range}</span>
                    <div className={styles.distBarOuter}>
                      <div className={styles.distBarInner} style={{ width: `${d.pct}%`, background: d.color }} />
                    </div>
                    <span className={styles.distCount}>{d.count} deals · {d.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Category Recovery ── */}
        <div className={styles.section}>
          <div>
            <h2 className={styles.sectionTitle}><BarChart3 size={18} /> Recovery Performance by Category</h2>
            <p className={styles.sectionSub}>How well each inventory category is being recovered.</p>
          </div>
          <div className={styles.panel}>
            <div className={styles.categoryList}>
              {CATEGORY_RECOVERY.map(cat => (
                <div key={cat.category} className={styles.categoryRow}>
                  <span className={styles.categoryName}>{cat.category}</span>
                  <div className={styles.categoryBarOuter}>
                    <div
                      className={styles.categoryBarInner}
                      style={{ width: `${cat.recoveryRate}%`, background: cat.color }}
                    />
                  </div>
                  <span className={styles.categoryRate}>{cat.recoveryRate}%</span>
                  <span className={styles.categoryMeta}>{fmtL(cat.inventoryValue)}</span>
                  <span className={styles.categoryMeta}>{cat.deals} deals</span>
                  <span className={styles.categoryMeta}>{cat.avgDays}d avg</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Channel + Buyer Segments ── */}
        <div className={styles.twoCol}>
          {/* Channel recovery */}
          <div className={styles.section}>
            <div>
              <h2 className={styles.sectionTitle}><ArrowRight size={18} /> Recovery by Sales Channel</h2>
              <p className={styles.sectionSub}>Prototype channel analytics — not real external integrations.</p>
            </div>
            <div className={styles.channelGrid}>
              {CHANNEL_RECOVERY.map(ch => (
                <div key={ch.channel} className={styles.channelCard}>
                  <p className={styles.channelName}>{ch.channel}</p>
                  <p className={styles.channelDeals}>{ch.deals} deals</p>
                  <p className={styles.channelValue}>{fmtL(ch.recovered)}</p>
                  <div className={styles.channelRateBar}>
                    <div className={styles.channelRateFill} style={{ width: `${ch.rate}%`, background: ch.color }} />
                  </div>
                  <span className={styles.channelRate} style={{ color: ch.color }}>{ch.rate}% recovery</span>
                </div>
              ))}
            </div>
          </div>

          {/* Buyer segment recovery */}
          <div className={styles.section}>
            <div>
              <h2 className={styles.sectionTitle}><Package size={18} /> Top Buyer Segments</h2>
              <p className={styles.sectionSub}>Ranked by total value recovered.</p>
            </div>
            <div className={styles.panel} style={{ overflow: 'hidden', padding: 0 }}>
              <div className={styles.tableOverflow}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Segment</th>
                      <th>Deals</th>
                      <th>Units</th>
                      <th>Recovered</th>
                      <th>Avg Deal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {BUYER_SEGMENT_RECOVERY.map(seg => (
                      <tr key={seg.segment}>
                        <td>
                          <div className={styles.segNameCell}>
                            <span className={styles.segAvatar} style={{ background: seg.color }}>
                              {seg.initials}
                            </span>
                            <span className={styles.segName}>{seg.segment}</span>
                          </div>
                        </td>
                        <td className={styles.numCell}>{seg.deals}</td>
                        <td className={styles.numCell}>{seg.unitsPurchased}</td>
                        <td className={styles.valueCell}>{fmtL(seg.recovered)}</td>
                        <td>{fmtK(seg.avgDeal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* ── Ageing vs Recovery ── */}
        <div className={styles.section}>
          <div>
            <h2 className={styles.sectionTitle}><Clock size={18} /> Ageing vs Recovery</h2>
            <p className={styles.sectionSub}>
              How inventory age affects recovery rate and discount required. Prototype data — not real market benchmarks.
            </p>
          </div>
          <div className={styles.panel}>
            <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr 70px 70px 50px 50px', gap: 12, padding: '0 0 8px', borderBottom: '1px solid var(--color-gray-100)' }}>
              {['Age Range', 'Recovery Bar', 'Rate', 'Discount', 'Items', 'Value'].map(h => (
                <span key={h} style={{ fontSize: '0.6rem', fontWeight: 700, color: 'var(--color-gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</span>
              ))}
            </div>
            <div className={styles.ageingTable}>
              {AGEING_RECOVERY.map(row => (
                <div
                  key={row.range}
                  style={{ display: 'grid', gridTemplateColumns: '90px 1fr 70px 70px 50px 50px', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-gray-50)' }}
                >
                  <span className={styles.ageingRange} style={{ color: row.color }}>{row.range}</span>
                  <div className={styles.ageingBarOuter}>
                    <div className={styles.ageingBarInner} style={{ width: `${row.recoveryRate}%`, background: row.color }} />
                  </div>
                  <span className={styles.ageingRate} style={{ color: row.color }}>{row.recoveryRate}%</span>
                  <span className={styles.ageingDiscount}>-{row.avgDiscount}%</span>
                  <span className={styles.ageingItems}>{row.items}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-gray-500)' }}>{fmtL(row.inventoryValue)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Recovery Opportunities ── */}
        <div className={styles.section}>
          <div>
            <h2 className={styles.sectionTitle}><Zap size={18} /> Recovery Opportunities</h2>
            <p className={styles.sectionSub}>Inventory requiring attention to improve recovery rate.</p>
          </div>
          <div className={styles.oppGrid}>
            {RECOVERY_OPPORTUNITIES.map(opp => (
              <div key={opp.id} className={styles.oppCard}>
                <div className={styles.oppHeader}>
                  <div>
                    <p className={styles.oppTitle}>{opp.title}</p>
                    <p className={styles.oppSku}>{opp.sku}</p>
                  </div>
                  <span className={`${styles.urgencyBadge} ${opp.urgency === 'High' ? styles.urgencyHigh : styles.urgencyMed}`}>
                    {opp.urgency}
                  </span>
                </div>
                <div className={styles.oppStats}>
                  <div className={styles.oppStat}>
                    <p className={styles.oppStatLabel}>Inventory Value</p>
                    <p className={styles.oppStatValue}>{fmtL(opp.inventoryValue)}</p>
                  </div>
                  <div className={styles.oppStat}>
                    <p className={styles.oppStatLabel}>Recovery Potential</p>
                    <p className={styles.oppStatValue} style={{ color: 'var(--color-emerald-600)' }}>{fmtL(opp.recoveryPotential)}</p>
                  </div>
                  <div className={styles.oppStat}>
                    <p className={styles.oppStatLabel}>Age</p>
                    <p className={styles.oppStatValue}>{opp.ageInDays} days</p>
                  </div>
                  <div className={styles.oppStat}>
                    <p className={styles.oppStatLabel}>Est. Recovery Rate</p>
                    <p className={styles.oppStatValue}>{opp.recoveryRate}%</p>
                  </div>
                </div>
                <p className={styles.oppAction}>Recommended: <strong>{opp.recommendedAction}</strong></p>
                <div className={styles.oppActionsRow}>
                  <Link to="/inventory" className={styles.oppBtn} id={`opp-view-inv-${opp.id}`}>View Inventory</Link>
                  <Link to="/buyer-matching" className={styles.oppBtn} id={`opp-buyer-match-${opp.id}`}>View Buyer Matches</Link>
                  <Link to="/offers" className={`${styles.oppBtn} ${styles.oppBtnPrimary}`} id={`opp-offers-${opp.id}`}>{opp.recommendedAction}</Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Recovery Insights ── */}
        <div className={styles.section}>
          <div>
            <h2 className={styles.sectionTitle}><TrendingUp size={18} /> Recovery Insights</h2>
            <p className={styles.sectionSub}>Actionable recommendations to improve your recovery performance.</p>
          </div>
          <div className={styles.insightGrid}>
            {RECOVERY_INSIGHTS.map(ins => (
              <div
                key={ins.id}
                className={`${styles.insightCard} ${ins.severity === 'high' ? styles.insightCardHigh : ins.severity === 'medium' ? styles.insightCardMed : ''}`}
              >
                <span className={styles.insightIcon}>{ins.icon}</span>
                <p className={styles.insightTitle}>{ins.title}</p>
                <p className={styles.insightBody}>{ins.body}</p>
                <Link to={ins.ctaPath} className={styles.insightBtn} id={`insight-cta-${ins.id}`}>
                  {ins.cta} <ArrowRight size={12} />
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* ── Recently Recovered Inventory ── */}
        <div className={styles.section}>
          <div>
            <h2 className={styles.sectionTitle}><ShieldCheck size={18} /> Recently Recovered Inventory</h2>
            <p className={styles.sectionSub}>Completed transactions and their recovery performance.</p>
          </div>
          <div className={styles.panel} style={{ padding: 0 }}>
            <div className={styles.tableOverflow}>
              <table className={styles.recoveredTable}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Original Value</th>
                    <th>Recovered</th>
                    <th>Recovery %</th>
                    <th>Buyer</th>
                    <th>Days</th>
                    <th>Channel</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {RECENT_RECOVERED.map(rec => {
                    const rate = Math.round((rec.recoveredValue / rec.originalValue) * 100);
                    return (
                      <tr key={rec.id}>
                        <td>
                          <div className={styles.productCell}>
                            <span className={styles.productName}>{rec.product}</span>
                            <span className={styles.productSku}>{rec.sku}</span>
                          </div>
                        </td>
                        <td>{fmtL(rec.originalValue)}</td>
                        <td className={styles.valueCell}>{fmtL(rec.recoveredValue)}</td>
                        <td>
                          <span
                            className={`${styles.rateCell} ${rate >= 80 ? styles.rateHigh : styles.rateMed}`}
                          >
                            {rate}%
                          </span>
                        </td>
                        <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {rec.buyer}
                        </td>
                        <td className={styles.numCell}>{rec.daysToRecover}</td>
                        <td>{rec.channel}</td>
                        <td>
                          <span className={styles.completedBadge}>{rec.status}</span>
                        </td>
                        <td>
                          <div className={styles.tableActions}>
                            <Link to={`/analytics/${rec.id}`} className={styles.tableLink}>View</Link>
                            <Link to={`/offers/${rec.offerId}`} className={styles.tableLink}>Deal</Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Export modal */}
      {exportOpen && <ExportModal onClose={() => setExport(false)} />}
    </DashboardLayout>
  );
}
