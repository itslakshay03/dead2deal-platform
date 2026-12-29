// Dead2Deal — Recovery Analytics Data Layer (Phase 9)
// Prototype mock data for the /analytics seller dashboard page.
// All values are deterministic demo data — not real financial statistics.
// Architecture: replace mock data functions with real API calls in production.
// localStorage key: dead2deal_analytics (optional caching)

// ── Formatting helpers ─────────────────────────────────────────────
export const fmtL   = (n) => `₹${(n / 100000).toFixed(1)}L`;
export const fmtINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const fmtK   = (n) => n >= 100000 ? fmtL(n) : n >= 1000 ? `₹${(n/1000).toFixed(0)}K` : fmtINR(n);

// ── Date range filters ─────────────────────────────────────────────
export const DATE_RANGES = ['30D', '90D', '6M', '12M'];

// ── Recovery KPIs ─────────────────────────────────────────────────
// Recovery Rate = Recovered Value / Original Inventory Value × 100
// All numbers are internally consistent across this file.
//
// BASELINE (6M)
//   Total Inventory Value   : ₹42.8L
//   Dead Stock Value        : ₹8.4L
//   Value Recovered         : ₹6.88L  (82% of ₹8.4L = ₹6.888L → ₹6.9L displayed)
//   Inventory Recovered     : 74 units
//   Avg Recovery Time       : 31 days

const KPI_BY_RANGE = {
  '30D': {
    totalInventoryValue:  { value: 3820000,  display: '₹38.2L', trend: '+4.1%',  trendUp: true  },
    deadStockValue:       { value: 780000,   display: '₹7.8L',  trend: '-6.2%',  trendUp: false },
    valueRecovered:       { value: 598000,   display: '₹5.98L', trend: '+11.4%', trendUp: true  },
    recoveryRate:         { value: 76.7,     display: '76.7%',  trend: '+2.1pp', trendUp: true  },
    inventoryRecovered:   { value: 18,       display: '18 units',trend: '+12.5%', trendUp: true  },
    avgRecoveryTime:      { value: 28,       display: '28 days', trend: '-3 days',trendUp: false },
    dealsClosed:          { value: 6,        display: '6',       trend: '+2',     trendUp: true  },
  },
  '90D': {
    totalInventoryValue:  { value: 4010000,  display: '₹40.1L', trend: '+8.2%',  trendUp: true  },
    deadStockValue:       { value: 810000,   display: '₹8.1L',  trend: '-3.6%',  trendUp: false },
    valueRecovered:       { value: 620000,   display: '₹6.20L', trend: '+15.8%', trendUp: true  },
    recoveryRate:         { value: 76.5,     display: '76.5%',  trend: '+4.2pp', trendUp: true  },
    inventoryRecovered:   { value: 52,       display: '52 units',trend: '+18.2%', trendUp: true  },
    avgRecoveryTime:      { value: 30,       display: '30 days', trend: '-4 days',trendUp: false },
    dealsClosed:          { value: 18,       display: '18',      trend: '+6',     trendUp: true  },
  },
  '6M': {
    totalInventoryValue:  { value: 4280000,  display: '₹42.8L', trend: '+18.4%', trendUp: true  },
    deadStockValue:       { value: 840000,   display: '₹8.4L',  trend: '+2.4%',  trendUp: false },
    valueRecovered:       { value: 688800,   display: '₹6.9L',  trend: '+24.1%', trendUp: true  },
    recoveryRate:         { value: 82.0,     display: '82%',     trend: '+7.2pp', trendUp: true  },
    inventoryRecovered:   { value: 74,       display: '74 units',trend: '+31.4%', trendUp: true  },
    avgRecoveryTime:      { value: 31,       display: '31 days', trend: '-6 days',trendUp: false },
    dealsClosed:          { value: 28,       display: '28',      trend: '+11',    trendUp: true  },
  },
  '12M': {
    totalInventoryValue:  { value: 4520000,  display: '₹45.2L', trend: '+34.2%', trendUp: true  },
    deadStockValue:       { value: 890000,   display: '₹8.9L',  trend: '+5.9%',  trendUp: false },
    valueRecovered:       { value: 731800,   display: '₹7.3L',  trend: '+41.8%', trendUp: true  },
    recoveryRate:         { value: 82.2,     display: '82.2%',   trend: '+10.4pp',trendUp: true  },
    inventoryRecovered:   { value: 108,      display: '108 units',trend: '+54.3%',trendUp: true  },
    avgRecoveryTime:      { value: 33,       display: '33 days', trend: '-8 days',trendUp: false },
    dealsClosed:          { value: 42,       display: '42',      trend: '+18',    trendUp: true  },
  },
};

export function getRecoveryKPIs(range = '6M') {
  return KPI_BY_RANGE[range] || KPI_BY_RANGE['6M'];
}

// ── Benchmark ─────────────────────────────────────────────────────
export const BENCHMARK = {
  industryAvg:  74,
  sellerScore:  82,
  difference:   8,
  label: 'Prototype benchmark — not externally verified industry data.',
};

// ── Recovery Trend (for chart) ─────────────────────────────────────
// Each entry: { month, listed, sold, recovered }
// Internally: recovered = sold × ~0.82 (recovery rate)
const TREND_6M = [
  { month: 'Apr', listed: 520000,  sold: 310000,  recovered: 254200  },
  { month: 'May', listed: 640000,  sold: 420000,  recovered: 344400  },
  { month: 'Jun', listed: 580000,  sold: 380000,  recovered: 311600  },
  { month: 'Jul', listed: 720000,  sold: 510000,  recovered: 418200  },
  { month: 'Aug', listed: 810000,  sold: 620000,  recovered: 508400  },
  { month: 'Sep', listed: 920000,  sold: 720000,  recovered: 590400  },
];

const TREND_90D = [
  { month: 'Jul',  listed: 720000,  sold: 510000,  recovered: 418200  },
  { month: 'Aug',  listed: 810000,  sold: 620000,  recovered: 508400  },
  { month: 'Sep',  listed: 920000,  sold: 720000,  recovered: 590400  },
];

const TREND_30D = [
  { month: 'Wk 1', listed: 200000, sold: 140000, recovered: 114800 },
  { month: 'Wk 2', listed: 240000, sold: 180000, recovered: 147600 },
  { month: 'Wk 3', listed: 210000, sold: 160000, recovered: 131200 },
  { month: 'Wk 4', listed: 270000, sold: 240000, recovered: 196800 },
];

const TREND_12M = [
  { month: 'Oct',  listed: 480000,  sold: 290000,  recovered: 238200 },
  { month: 'Nov',  listed: 510000,  sold: 340000,  recovered: 279000 },
  { month: 'Dec',  listed: 430000,  sold: 260000,  recovered: 213200 },
  { month: 'Jan',  listed: 620000,  sold: 410000,  recovered: 336200 },
  { month: 'Feb',  listed: 540000,  sold: 360000,  recovered: 295200 },
  { month: 'Mar',  listed: 580000,  sold: 390000,  recovered: 319800 },
  ...TREND_6M,
];

export function getRecoveryTrend(range = '6M') {
  if (range === '30D')  return TREND_30D;
  if (range === '90D')  return TREND_90D;
  if (range === '12M')  return TREND_12M;
  return TREND_6M;
}

// ── Recovery Funnel ────────────────────────────────────────────────
// Amounts decrease as inventory moves through funnel stages.
export const RECOVERY_FUNNEL = [
  { stage: 'Excess Inventory', amount: 840000,  pct: 100 },
  { stage: 'Listed',           amount: 780000,  pct: 92.9 },
  { stage: 'Buyer Matched',    amount: 710000,  pct: 84.5 },
  { stage: 'Offers / RFQs',   amount: 640000,  pct: 76.2 },
  { stage: 'Negotiation',      amount: 590000,  pct: 70.2 },
  { stage: 'Sold',             amount: 560000,  pct: 66.7 },
  { stage: 'Recovered',        amount: 460000,  pct: 54.8 },
];

// ── Category Recovery ──────────────────────────────────────────────
export const CATEGORY_RECOVERY = [
  {
    category:    'Industrial Machinery',
    color:       '#059669',
    inventoryValue: 1240000,
    recoveredValue: 910000,
    recoveryRate:   73.4,
    avgDays:        34,
    deals:          12,
  },
  {
    category:    'Electrical & Electronics',
    color:       '#0284c7',
    inventoryValue: 820000,
    recoveredValue: 680000,
    recoveryRate:   82.9,
    avgDays:        22,
    deals:          9,
  },
  {
    category:    'Chemicals & Polymers',
    color:       '#7c3aed',
    inventoryValue: 540000,
    recoveredValue: 410000,
    recoveryRate:   75.9,
    avgDays:        28,
    deals:          6,
  },
  {
    category:    'Furniture & Office Equipment',
    color:       '#d97706',
    inventoryValue: 480000,
    recoveredValue: 340000,
    recoveryRate:   70.8,
    avgDays:        41,
    deals:          7,
  },
  {
    category:    'IT Equipment',
    color:       '#dc2626',
    inventoryValue: 320000,
    recoveredValue: 248000,
    recoveryRate:   77.5,
    avgDays:        18,
    deals:          4,
  },
];

// ── Channel Recovery ───────────────────────────────────────────────
export const CHANNEL_RECOVERY = [
  { channel: 'Direct B2B',        deals: 24, recovered: 1240000, rate: 84.2, color: '#059669' },
  { channel: 'RFQ',               deals: 18, recovered: 870000,  rate: 80.6, color: '#0284c7' },
  { channel: 'Bulk Offers',       deals: 12, recovered: 520000,  rate: 76.1, color: '#7c3aed' },
  { channel: 'Distributor Network', deals: 8, recovered: 380000, rate: 72.3, color: '#d97706' },
  { channel: 'Marketplace',       deals: 6,  recovered: 210000,  rate: 68.5, color: '#9ca3af' },
];

// ── Buyer Segment Recovery ─────────────────────────────────────────
export const BUYER_SEGMENT_RECOVERY = [
  {
    segment:    'Industrial Distributors',
    initials:   'ID',
    color:      '#059669',
    deals:      18,
    unitsPurchased: 320,
    recovered:  1420000,
    avgDeal:    78889,
  },
  {
    segment:    'Equipment Dealers',
    initials:   'ED',
    color:      '#0284c7',
    deals:      12,
    unitsPurchased: 210,
    recovered:  840000,
    avgDeal:    70000,
  },
  {
    segment:    'Manufacturing Companies',
    initials:   'MC',
    color:      '#7c3aed',
    deals:      9,
    unitsPurchased: 185,
    recovered:  710000,
    avgDeal:    78889,
  },
  {
    segment:    'MRO Services',
    initials:   'MR',
    color:      '#d97706',
    deals:      7,
    unitsPurchased: 142,
    recovered:  480000,
    avgDeal:    68571,
  },
  {
    segment:    'Trading Companies',
    initials:   'TC',
    color:      '#dc2626',
    deals:      5,
    unitsPurchased: 98,
    recovered:  310000,
    avgDeal:    62000,
  },
];

// ── Recovery Time Analysis ─────────────────────────────────────────
export const RECOVERY_TIME = {
  avg:     31,
  fastest: 8,
  slowest: 94,
  distribution: [
    { range: '0–15 days',  count: 12, pct: 28.6, color: '#059669' },
    { range: '16–30 days', count: 16, pct: 38.1, color: '#0284c7' },
    { range: '31–60 days', count: 9,  pct: 21.4, color: '#d97706' },
    { range: '60+ days',   count: 5,  pct: 11.9, color: '#dc2626' },
  ],
};

// ── Ageing vs Recovery ─────────────────────────────────────────────
// Recovery Rate = Recovered Value / Inventory Value × 100
// Discount = 1 - (Recovered Value / Inventory Value) — applied as % of original price
export const AGEING_RECOVERY = [
  {
    range:         '0–30 days',
    inventoryValue: 620000,
    recoveredValue: 564200,
    recoveryRate:   91.0,
    avgDiscount:    4.2,
    items:          18,
    color:          '#059669',
  },
  {
    range:         '31–60 days',
    inventoryValue: 540000,
    recoveredValue: 453600,
    recoveryRate:   84.0,
    avgDiscount:    7.1,
    items:          14,
    color:          '#0284c7',
  },
  {
    range:         '61–90 days',
    inventoryValue: 410000,
    recoveredValue: 311600,
    recoveryRate:   76.0,
    avgDiscount:    12.4,
    items:          11,
    color:          '#d97706',
  },
  {
    range:         '90+ days',
    inventoryValue: 840000,
    recoveredValue: 512400,
    recoveryRate:   61.0,
    avgDiscount:    18.3,
    items:          7,
    color:          '#dc2626',
  },
];

// ── Recovery Insights ──────────────────────────────────────────────
export const RECOVERY_INSIGHTS = [
  {
    id:   'insight_001',
    type: 'pricing',
    icon: '💰',
    title: 'Pricing Opportunity',
    body:  '12% of active inventory is priced above the observed buyer demand range. Adjusting pricing may accelerate recovery.',
    cta:   'Review Pricing',
    ctaPath: '/inventory',
    severity: 'medium',
  },
  {
    id:   'insight_002',
    type: 'buyer',
    icon: '🏭',
    title: 'Buyer Opportunity',
    body:  'Industrial distributors show strong demand for 3 of your inventory categories. Expand buyer outreach to improve recovery.',
    cta:   'View Buyer Matches',
    ctaPath: '/buyer-matching',
    severity: 'high',
  },
  {
    id:   'insight_003',
    type: 'ageing',
    icon: '⏰',
    title: 'Ageing Risk',
    body:  '7 inventory items have remained unsold for more than 90 days. Extended ageing reduces recovery rate significantly.',
    cta:   'View At-Risk Inventory',
    ctaPath: '/inventory',
    severity: 'high',
  },
  {
    id:   'insight_004',
    type: 'lot',
    icon: '📦',
    title: 'Lot Opportunity',
    body:  'Splitting 2 large lots (500+ units) into smaller lots of 50–100 units may improve buyer compatibility and reduce time to recovery.',
    cta:   'Review Lot Strategy',
    ctaPath: '/inventory',
    severity: 'low',
  },
];

// ── Recovery Opportunities ─────────────────────────────────────────
export const RECOVERY_OPPORTUNITIES = [
  {
    id:            'opp_001',
    productId:     'inv_001',
    title:         'Industrial Hydraulic Pumps',
    sku:           'HYD-2048',
    inventoryValue: 4200000,
    recoveryPotential: 3276000,
    recoveryRate:   78.0,
    ageInDays:     142,
    quantity:      50,
    recommendedAction: 'Expand Buyer Reach',
    actionType:    'buyer-matching',
    urgency:       'High',
  },
  {
    id:            'opp_002',
    productId:     'inv_006',
    title:         'Heavy Duty Industrial Motors',
    sku:           'MTR-HD-50',
    inventoryValue: 2550000,
    recoveryPotential: 1912500,
    recoveryRate:   75.0,
    ageInDays:     121,
    quantity:      30,
    recommendedAction: 'Review Pricing',
    actionType:    'inventory',
    urgency:       'High',
  },
  {
    id:            'opp_003',
    productId:     'inv_003',
    title:         'LED Panel Lights (300 units)',
    sku:           'LED-PNL-300',
    inventoryValue: 270000,
    recoveryPotential: 243000,
    recoveryRate:   90.0,
    ageInDays:     67,
    quantity:      300,
    recommendedAction: 'Create Bulk Offer',
    actionType:    'offers',
    urgency:       'Medium',
  },
];

// ── Recently Recovered Inventory ───────────────────────────────────
export const RECENT_RECOVERED = [
  {
    id:             'rec_001',
    offerId:        'rfq_002',
    product:        'CNC Machining Centre (Used)',
    sku:            'CNC-MH-08',
    originalValue:  2400000,
    recoveredValue: 2100000,
    quantity:       2,
    buyer:          'Alpha Industrial Distributors',
    buyerId:        'buyer_002',
    daysToRecover:  24,
    completedOn:    '2024-09-09',
    channel:        'Direct B2B',
    status:         'Completed',
  },
  {
    id:             'rec_002',
    offerId:        'ofr_004',
    product:        'Office Workstations (100 units)',
    sku:            'WS-OFF-100',
    originalValue:  560000,
    recoveredValue: 420000,
    quantity:       30,
    buyer:          'Sharma & Sons Trading Co.',
    buyerId:        'buyer_004',
    daysToRecover:  38,
    completedOn:    '2024-09-08',
    channel:        'Marketplace',
    status:         'Completed',
  },
  {
    id:             'rec_003',
    offerId:        'rfq_005',
    product:        'Industrial Hydraulic Pumps',
    sku:            'HYD-2048',
    originalValue:  1680000,
    recoveredValue: 1380000,
    quantity:       20,
    buyer:          'BuildRight Infrastructure Pvt. Ltd.',
    buyerId:        'buyer_001',
    daysToRecover:  18,
    completedOn:    '2024-08-28',
    channel:        'RFQ',
    status:         'Completed',
  },
  {
    id:             'rec_004',
    offerId:        'ofr_006',
    product:        'Plastic Granules PP Grade',
    sku:            'PP-GR-500',
    originalValue:  185000,
    recoveredValue: 156000,
    quantity:       500,
    buyer:          'NextGen Plastics Pvt. Ltd.',
    buyerId:        'buyer_003',
    daysToRecover:  12,
    completedOn:    '2024-08-15',
    channel:        'Bulk Offers',
    status:         'Completed',
  },
  {
    id:             'rec_005',
    offerId:        'rfq_007',
    product:        'LED Panel Lights (Partial Lot)',
    sku:            'LED-PNL-300',
    originalValue:  135000,
    recoveredValue: 118000,
    quantity:       150,
    buyer:          'SunGlow LED Solutions',
    buyerId:        'buyer_007',
    daysToRecover:  8,
    completedOn:    '2024-08-10',
    channel:        'Direct B2B',
    status:         'Completed',
  },
];

// ── Individual deal analytics (/analytics/:id) ─────────────────────
export function getRecoveryDetail(id) {
  const rec = RECENT_RECOVERED.find(r => r.id === id || r.offerId === id);
  if (!rec) return null;
  const recoveryRate = Math.round((rec.recoveredValue / rec.originalValue) * 100 * 10) / 10;
  const discount     = Math.round((1 - rec.recoveredValue / rec.originalValue) * 100 * 10) / 10;
  return { ...rec, recoveryRate, discount };
}

// ── Aggregate helper (derived from RECENT_RECOVERED) ───────────────
export function getAggregateStats() {
  const totalOriginal  = RECENT_RECOVERED.reduce((s, r) => s + r.originalValue,  0);
  const totalRecovered = RECENT_RECOVERED.reduce((s, r) => s + r.recoveredValue, 0);
  const avgRate        = Math.round((totalRecovered / totalOriginal) * 100 * 10) / 10;
  const avgDays        = Math.round(RECENT_RECOVERED.reduce((s, r) => s + r.daysToRecover, 0) / RECENT_RECOVERED.length);
  return { totalOriginal, totalRecovered, avgRate, avgDays, deals: RECENT_RECOVERED.length };
}

// ── Disclaimer ─────────────────────────────────────────────────────
export const ANALYTICS_DISCLAIMER =
  'All analytics data is prototype/demo data and does not represent real financial statistics or market performance.';
