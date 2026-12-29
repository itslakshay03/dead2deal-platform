// Dead2Deal — Seller Dashboard Mock Data
// Phase 4: Extended with all dashboard sections
// NOTE: Inventory health categories describe inventory MOVEMENT/AGE, NOT physical condition grades.
// Physical condition is always seller-declared: New / Unused | Open Box | Used | Refurbished

/* ── Seller Profile (mock current seller) ── */
export const currentSeller = {
  id: 'seller_001',
  name: 'KSB India Pvt. Ltd.',
  contactName: 'Raj Mehta',
  logoColor: '#059669',
  initials: 'KI',
  verified: true,
  memberSince: 'Mar 2023',
  location: 'Noida, UP',
};

/* ── KPI Overview ── */
export const dashboardKPIs = {
  totalInventoryValue:  { amount: 4280000, label: 'Total Inventory Value',  trend: '+8.2%',  trendUp: true,  description: 'Across all active and at-risk listings' },
  deadStockValue:       { amount: 840000,  label: 'Dead Stock Value',        trend: '+12.1%', trendUp: false, description: 'Inventory unsold for 90+ days' },
  atRiskInventory:      { amount: 570000,  label: 'At-Risk Inventory',       trend: '+4.7%',  trendUp: false, description: 'Inventory approaching dead-stock threshold' },
  recoveryOpportunity:  { amount: 690000,  label: 'Recovery Opportunity',    trend: '+18.4%', trendUp: true,  description: 'Estimated recoverable value from current dead stock' },
  activeBuyers:         { count: 128,      label: 'Active Buyers',           trend: '+22%',   trendUp: true,  description: 'Verified buyers browsing your categories' },
  pendingRFQs:          { count: 14,       label: 'Pending RFQs',            trend: '+6',     trendUp: true,  description: 'Unanswered requests requiring action' },
};

/* ── Inventory Health Distribution ──
   IMPORTANT: These describe inventory MOVEMENT/AGE/RISK, NOT physical condition grades.
   Healthy = selling within normal cycle | Slow Moving = 30-60 days unsold
   At Risk = 60-90 days | Dead Stock = 90+ days unsold
── */
export const inventoryHealthData = [
  { label: 'Healthy',      value: 42, count: 52,  color: '#059669', description: 'Selling within normal cycle' },
  { label: 'Slow Moving',  value: 28, count: 35,  color: '#0284c7', description: '30–60 days without movement' },
  { label: 'At Risk',      value: 18, count: 22,  color: '#d97706', description: '60–90 days without movement' },
  { label: 'Dead Stock',   value: 12, count: 15,  color: '#dc2626', description: '90+ days without movement' },
];

/* ── Inventory Value Trend (Last 6 months) ── */
export const inventoryValueTrend = [
  { month: 'Apr', totalValue: 38, deadStock: 6,  recovered: 4  },
  { month: 'May', totalValue: 42, deadStock: 7,  recovered: 6  },
  { month: 'Jun', totalValue: 39, deadStock: 8,  recovered: 5  },
  { month: 'Jul', totalValue: 45, deadStock: 8,  recovered: 8  },
  { month: 'Aug', totalValue: 43, deadStock: 9,  recovered: 7  },
  { month: 'Sep', totalValue: 42.8,deadStock:8.4,recovered: 9.2},
];

/* ── Recovery Opportunities ── */
export const recoveryOpportunities = [
  {
    id: 'prod_001',
    product: 'Industrial Hydraulic Pumps',
    category: 'Industrial Machinery',
    quantity: 50,
    unit: 'units',
    inventoryValue: 840000,
    inventoryAge: 142,
    riskLevel: 'High',
    estimatedRecovery: 690000,
    recoveryRate: 82,
    demand: 'High',
    demandTrend: 'Stable',
    recommendedAction: 'Target industrial distributors with 10–50 unit lots. Demand is stable from EPC contractors.',
    actionLabel: 'Create Listing',
    image: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=80&q=80',
  },
  {
    id: 'prod_005',
    product: 'CNC Machining Centre (Used)',
    category: 'Industrial Machinery',
    quantity: 5,
    unit: 'units',
    inventoryValue: 2400000,
    inventoryAge: 98,
    riskLevel: 'High',
    estimatedRecovery: 1920000,
    recoveryRate: 80,
    demand: 'Moderate',
    demandTrend: 'Declining',
    recommendedAction: 'Reprice to ₹3.8L–₹4.2L and target precision manufacturers. Consider lot of 2–3 units.',
    actionLabel: 'Reprice',
    image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=80&q=80',
  },
  {
    id: 'prod_008',
    product: 'LED Panel Lights (Open Box)',
    category: 'Electronics',
    quantity: 300,
    unit: 'units',
    inventoryValue: 270000,
    inventoryAge: 67,
    riskLevel: 'Medium',
    estimatedRecovery: 216000,
    recoveryRate: 80,
    demand: 'High',
    demandTrend: 'Increasing',
    recommendedAction: 'Split into lots of 50 units. Target commercial builders and facility managers.',
    actionLabel: 'Adjust Lot',
    image: 'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=80&q=80',
  },
  {
    id: 'prod_new',
    product: 'Plastic Granules (PP Grade)',
    category: 'Raw Materials',
    quantity: 500,
    unit: 'kg',
    inventoryValue: 185000,
    inventoryAge: 34,
    riskLevel: 'Low',
    estimatedRecovery: 157250,
    recoveryRate: 85,
    demand: 'Moderate',
    demandTrend: 'Stable',
    recommendedAction: 'List now to avoid dead-stock risk. Target plastics processors and packaging manufacturers.',
    actionLabel: 'List Now',
    image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=80&q=80',
  },
];

/* ── Inventory Intelligence ── */
export const inventoryIntelligence = {
  // For the "top" at-risk product: Industrial Hydraulic Pumps (prod_001)
  focusProduct: 'Industrial Hydraulic Pumps',
  demand: {
    level: 'High',
    trend: 'Stable',
    confidence: 87,
    explanation: 'Current buyer activity shows strong interest from industrial distributors and EPC contractors in your region.',
  },
  recommendedPrice: {
    low: 1180000,
    high: 1300000,
    current: 1250000,
    explanation: 'Based on 6 comparable listings, active buyer RFQs, and inventory age of 142 days. Price is within optimal range.',
  },
  targetBuyers: {
    segments: ['Industrial Distributors', 'EPC Companies', 'Plant Operators'],
    topSegment: 'Industrial Distributors',
    matchCount: 12,
    explanation: 'Industrial distributors account for 68% of demand for this category based on recent RFQ analysis.',
  },
  lotSize: {
    recommended: '10–50 units',
    current: '50 units (full lot)',
    explanation: 'Splitting into 10–50 unit lots may increase buyer pool by 3×. Smaller buyers can participate.',
  },
  salesChannel: {
    recommended: 'Direct B2B + Distributor Network',
    channels: ['Direct B2B', 'Distributors'],
    explanation: 'High-value industrial machinery performs best via direct B2B with verified business buyers.',
  },
  strategy: {
    title: 'Recovery Strategy',
    recommendation: 'Split inventory into 2–3 lots of 10–20 units each. Target regional industrial distributors in Maharashtra and Gujarat. Price at ₹1.18L–₹1.3L per unit. Listing age of 142 days requires urgent action.',
    urgency: 'High',
    expectedDays: '14–30 days to recovery',
  },
};

/* ── Dead Stock Risk Table ── */
export const deadStockRiskItems = [
  {
    id: 'risk_001',
    product: 'Industrial Hydraulic Pumps',
    category: 'Industrial Machinery',
    condition: 'New / Unused',
    daysInInventory: 142,
    currentValue: 840000,
    riskLevel: 'High',
    demandTrend: 'Stable',
    recommendedAction: 'Reprice and target distributors immediately',
    actionLabel: 'Take Action',
  },
  {
    id: 'risk_002',
    product: 'CNC Machining Centre',
    category: 'Industrial Machinery',
    condition: 'Used',
    daysInInventory: 98,
    currentValue: 2400000,
    riskLevel: 'High',
    demandTrend: 'Declining',
    recommendedAction: 'Reduce price 10–15% and split lot',
    actionLabel: 'Reprice',
  },
  {
    id: 'risk_003',
    product: 'Office Workstations',
    category: 'Furniture',
    condition: 'Used',
    daysInInventory: 78,
    currentValue: 560000,
    riskLevel: 'Medium',
    demandTrend: 'Stable',
    recommendedAction: 'Promote to corporate relocation buyers',
    actionLabel: 'Promote',
  },
  {
    id: 'risk_004',
    product: 'LED Panel Lights',
    category: 'Electronics',
    condition: 'Open Box',
    daysInInventory: 67,
    currentValue: 270000,
    riskLevel: 'Medium',
    demandTrend: 'Increasing',
    recommendedAction: 'Split into smaller lots — high demand window',
    actionLabel: 'Adjust Lot',
  },
  {
    id: 'risk_005',
    product: 'Plastic Granules (PP)',
    category: 'Raw Materials',
    condition: 'New / Unused',
    daysInInventory: 34,
    currentValue: 185000,
    riskLevel: 'Low',
    demandTrend: 'Stable',
    recommendedAction: 'List promptly to maintain healthy cycle',
    actionLabel: 'List Now',
  },
];

/* ── Buyer Demand ── */
export const buyerDemandData = {
  categories: [
    { name: 'Industrial Machinery', demand: 92, trend: 'Increasing', buyers: 48, rfqs: 12 },
    { name: 'Electronics',          demand: 78, trend: 'Stable',     buyers: 34, rfqs: 8  },
    { name: 'Raw Materials',        demand: 65, trend: 'Stable',     buyers: 22, rfqs: 5  },
    { name: 'Furniture',            demand: 45, trend: 'Declining',  buyers: 14, rfqs: 3  },
    { name: 'Packaging Materials',  demand: 58, trend: 'Increasing', buyers: 18, rfqs: 4  },
    { name: 'Automotive Parts',     demand: 72, trend: 'Increasing', buyers: 28, rfqs: 7  },
  ],
  activeSegments: [
    { name: 'Industrial Distributors', count: 48, trend: 'up'   },
    { name: 'EPC Companies',           count: 31, trend: 'up'   },
    { name: 'Plant Operators',         count: 24, trend: 'stable'},
    { name: 'Corporate Buyers',        count: 19, trend: 'down' },
    { name: 'Manufacturers',           count: 16, trend: 'up'   },
  ],
  recentRFQActivity: { thisWeek: 14, lastWeek: 8, change: '+75%' },
};

/* ── Offers & RFQs Table ── */
export const offersAndRFQs = [
  {
    id: 'rfq_001',
    type: 'RFQ',
    buyer: 'Mehta Industrial Corp.',
    buyerLocation: 'Mumbai, MH',
    verified: true,
    product: 'Industrial Hydraulic Pumps',
    quantity: 20,
    offerPrice: null,
    targetPrice: 1100000,
    status: 'New',
    receivedDate: '12 Sep 2024',
    expiresIn: '5 days',
  },
  {
    id: 'rfq_002',
    type: 'Offer',
    buyer: 'Ravi Precision Tools',
    buyerLocation: 'Pune, MH',
    verified: true,
    product: 'CNC Machining Centre',
    quantity: 2,
    offerPrice: 3800000,
    targetPrice: null,
    status: 'Under Negotiation',
    receivedDate: '10 Sep 2024',
    expiresIn: '2 days',
  },
  {
    id: 'rfq_003',
    type: 'RFQ',
    buyer: 'BuildRight Infra Ltd.',
    buyerLocation: 'Chennai, TN',
    verified: true,
    product: 'LED Panel Lights',
    quantity: 100,
    offerPrice: null,
    targetPrice: 850,
    status: 'New',
    receivedDate: '11 Sep 2024',
    expiresIn: '4 days',
  },
  {
    id: 'rfq_004',
    type: 'Offer',
    buyer: 'Sharma & Sons Trading',
    buyerLocation: 'Delhi, DL',
    verified: false,
    product: 'Office Workstations',
    quantity: 30,
    offerPrice: 420000,
    targetPrice: null,
    status: 'Accepted',
    receivedDate: '08 Sep 2024',
    expiresIn: null,
  },
  {
    id: 'rfq_005',
    type: 'RFQ',
    buyer: 'NextGen Plastics Pvt. Ltd.',
    buyerLocation: 'Ahmedabad, GJ',
    verified: true,
    product: 'Plastic Granules (PP Grade)',
    quantity: 200,
    offerPrice: null,
    targetPrice: 320,
    status: 'New',
    receivedDate: '12 Sep 2024',
    expiresIn: '6 days',
  },
  {
    id: 'rfq_006',
    type: 'Offer',
    buyer: 'Alpha Distributors',
    buyerLocation: 'Hyderabad, TG',
    verified: true,
    product: 'Industrial Hydraulic Pumps',
    quantity: 10,
    offerPrice: 980000,
    targetPrice: null,
    status: 'Expired',
    receivedDate: '01 Sep 2024',
    expiresIn: null,
  },
];

/* ── Recovery Performance ── */
export const recoveryPerformance = {
  inventoryListed:   { value: 124,      label: 'Listings Created',   trend: '+12%',  trendUp: true  },
  inventorySold:     { value: 68,       label: 'Listings Sold',      trend: '+18%',  trendUp: true  },
  valueRecovered:    { amount: 1860000, label: 'Value Recovered',    trend: '+22%',  trendUp: true  },
  avgRecoveryRate:   { value: 74,       label: 'Avg. Recovery Rate', trend: '+4pts', trendUp: true, unit: '%' },
  avgDaysToSell:     { value: 38,       label: 'Avg. Days to Sell',  trend: '-8d',   trendUp: true, unit: 'days' },
};

/* ── Recent Inventory Listings ── */
export const recentListings = [
  {
    id: 'prod_001',
    product: 'Industrial Hydraulic Pumps',
    category: 'Industrial Machinery',
    quantity: 50,
    quantityUnit: 'units',
    value: 840000,
    condition: 'New / Unused',
    inventoryAge: 142,
    status: 'Live',
    offers: 3,
    image: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=56&q=80',
  },
  {
    id: 'prod_005',
    product: 'CNC Machining Centre (Used)',
    category: 'Industrial Machinery',
    quantity: 5,
    quantityUnit: 'units',
    value: 2400000,
    condition: 'Used',
    inventoryAge: 98,
    status: 'Live',
    offers: 2,
    image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=56&q=80',
  },
  {
    id: 'prod_008',
    product: 'LED Panel Lights (300 units)',
    category: 'Electronics',
    quantity: 300,
    quantityUnit: 'units',
    value: 270000,
    condition: 'Open Box',
    inventoryAge: 67,
    status: 'Live',
    offers: 5,
    image: 'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=56&q=80',
  },
  {
    id: 'prod_004',
    product: 'Office Workstations',
    category: 'Furniture',
    quantity: 100,
    quantityUnit: 'units',
    value: 560000,
    condition: 'Used',
    inventoryAge: 78,
    status: 'Live',
    offers: 2,
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=56&q=80',
  },
  {
    id: 'prod_new',
    product: 'Plastic Granules (PP Grade)',
    category: 'Raw Materials',
    quantity: 500,
    quantityUnit: 'kg',
    value: 185000,
    condition: 'New / Unused',
    inventoryAge: 34,
    status: 'Under Review',
    offers: 0,
    image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=56&q=80',
  },
];

/* ── Inventory Health (legacy compat) ── */
export const conditionDistribution = inventoryHealthData;
