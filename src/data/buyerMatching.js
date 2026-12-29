// Dead2Deal — Buyer Matching Data Layer (Phase 8)
//
// PROTOTYPE MATCHING LOGIC — replace with ML/recommendation service later.
//
// Commercial Match Score (0–100) is computed deterministically from 5 factors:
//   Category Fit   30%
//   Quantity Fit   20%
//   Price Fit      20%
//   Location Fit   15%
//   Demand Fit     15%
//
// This is mock intelligence. Do NOT call it a production ML model.

import { BUYERS, DEMAND_LEVEL } from './buyers.js';
import { CONDITIONS } from './products.js';

// ── Geo proximity weights ────────────────────────────────────────
const LOCATION_ZONES = {
  'Delhi NCR':     ['Delhi', 'Noida', 'Gurgaon', 'Faridabad', 'Ghaziabad'],
  'North India':   ['Delhi', 'UP', 'HR', 'PB', 'Uttarakhand', 'Chandigarh'],
  'South India':   ['Karnataka', 'Telangana', 'Andhra Pradesh', 'Tamil Nadu', 'Kerala'],
  'West India':    ['Maharashtra', 'Gujarat', 'Rajasthan', 'Goa'],
  'East India':    ['West Bengal', 'Odisha', 'Bihar', 'Jharkhand'],
  'Pan India':     ['ALL'],
};

function locationFitScore(inventoryLocation, buyerLocationPref) {
  if (!buyerLocationPref || buyerLocationPref.toLowerCase().includes('pan india')) return 90;
  const inv = inventoryLocation?.toLowerCase() || '';
  const pref = buyerLocationPref?.toLowerCase() || '';
  if (inv.includes('noida') || inv.includes('delhi')) {
    if (pref.includes('delhi') || pref.includes('north india')) return 100;
    if (pref.includes('pan india')) return 90;
    return 50;
  }
  if (inv.includes('mumbai') || inv.includes('pune')) {
    if (pref.includes('maharashtra') || pref.includes('west') || pref.includes('pan india')) return 95;
    return 40;
  }
  return 60;
}

// ── Category matching ────────────────────────────────────────────
const CATEGORY_MAP = {
  'Industrial Machinery':       ['Industrial Machinery', 'CNC Equipment', 'Hydraulic Systems', 'Pumps & Motors', 'Hydraulic Equipment'],
  'Electrical & Electronics':   ['Electrical & Electronics', 'LED Products', 'Lighting', 'Electronic Components'],
  'Electrical Components':      ['Electrical & Electronics', 'Electronic Components'],
  'Metals & Raw Materials':     ['Metals & Raw Materials', 'Construction Materials'],
  'Chemicals & Polymers':       ['Chemicals & Polymers', 'Plastic Granules', 'Raw Materials'],
  'Packaging Materials':        ['Packaging Materials'],
  'Automotive Components':      ['Automotive Components', 'Spare Parts'],
  'Furniture & Office Equipment': ['Furniture & Office Equipment', 'IT Equipment'],
  'Pharmaceuticals':            ['Pharmaceutical'],
  'Textiles & Apparel':         ['Textile & Apparel'],
  'Food & Beverages':           ['Food & Beverage Processing'],
  'Construction & Infrastructure': ['Construction Materials', 'Construction & Infrastructure'],
  'IT Equipment':               ['IT Equipment', 'Electronics'],
};

function categoryFitScore(inventoryCategory, buyerDemandCategories) {
  if (!inventoryCategory || !buyerDemandCategories?.length) return 0;
  const mapped = CATEGORY_MAP[inventoryCategory] || [inventoryCategory];
  const overlap = buyerDemandCategories.some(bc =>
    mapped.some(mc => mc.toLowerCase().includes(bc.toLowerCase()) || bc.toLowerCase().includes(mc.toLowerCase()))
  );
  if (overlap) return 100;
  // Partial match
  const partial = buyerDemandCategories.some(bc => inventoryCategory.toLowerCase().includes(bc.toLowerCase().split(' ')[0]));
  return partial ? 60 : 10;
}

// ── Quantity fit ─────────────────────────────────────────────────
function quantityFitScore(inventoryQty, buyerMin, buyerMax) {
  if (!inventoryQty) return 50;
  if (inventoryQty >= buyerMin && inventoryQty <= buyerMax) return 100;
  if (inventoryQty >= buyerMin * 0.5 && inventoryQty <= buyerMax * 2) return 80;
  if (inventoryQty >= buyerMin * 0.2 || inventoryQty <= buyerMax * 3) return 55;
  return 25;
}

// ── Price fit ────────────────────────────────────────────────────
function priceFitScore(inventoryPrice, buyerPriceMin, buyerPriceMax) {
  if (!inventoryPrice || !buyerPriceMin || !buyerPriceMax) return 60;
  if (inventoryPrice >= buyerPriceMin && inventoryPrice <= buyerPriceMax) return 100;
  if (inventoryPrice <= buyerPriceMax * 1.2 && inventoryPrice >= buyerPriceMin * 0.8) return 85;
  if (inventoryPrice <= buyerPriceMax * 1.5 || inventoryPrice >= buyerPriceMin * 0.5) return 55;
  return 20;
}

// ── Demand fit ───────────────────────────────────────────────────
function demandFitScore(demandLevel) {
  if (demandLevel === DEMAND_LEVEL.HIGH)   return 100;
  if (demandLevel === DEMAND_LEVEL.MEDIUM) return 65;
  return 30;
}

// ── Match reasons ────────────────────────────────────────────────
function buildMatchReasons(catFit, qtyFit, priceFit, locFit, demandFit) {
  const reasons = [];
  if (catFit  >= 80) reasons.push('Category match — buyer actively purchases this type of inventory');
  else if (catFit >= 50) reasons.push('Partial category overlap with buyer demand categories');
  if (qtyFit  >= 80) reasons.push('Quantity within buyer\'s typical order range');
  else if (qtyFit >= 55) reasons.push('Quantity is compatible with buyer requirements');
  if (priceFit >= 80) reasons.push('Price falls within buyer\'s preferred price range');
  else if (priceFit >= 55) reasons.push('Price is close to buyer\'s target range');
  if (locFit  >= 80) reasons.push('Geographic proximity — low logistics friction');
  else if (locFit >= 50) reasons.push('Delivery feasible within buyer\'s service area');
  if (demandFit >= 80) reasons.push('Buyer segment shows high active demand signal');
  else if (demandFit >= 50) reasons.push('Moderate demand detected in buyer segment');
  return reasons.slice(0, 5);
}

// ── Factor-level labels ──────────────────────────────────────────
function factorLabel(score) {
  if (score >= 80) return 'High';
  if (score >= 55) return 'Medium';
  return 'Low';
}

// ── Core scoring ─────────────────────────────────────────────────
export function computeMatchScore(inventory, buyer) {
  const catFit    = categoryFitScore(inventory.category, buyer.demandCategories);
  const qtyFit    = quantityFitScore(inventory.quantity, buyer.typicalQuantity.min, buyer.typicalQuantity.max);
  const priceFit  = priceFitScore(inventory.pricePerUnit, buyer.preferredPriceRange.min, buyer.preferredPriceRange.max);
  const locFit    = locationFitScore(inventory.location, buyer.locationPreference);
  const demandFit = demandFitScore(buyer.demandLevel);

  // Weighted average (30/20/20/15/15)
  const score = Math.round(
    catFit   * 0.30 +
    qtyFit   * 0.20 +
    priceFit * 0.20 +
    locFit   * 0.15 +
    demandFit * 0.15
  );

  return {
    score: Math.min(99, Math.max(1, score)),
    factors: {
      category:  { score: catFit,    label: factorLabel(catFit)    },
      quantity:  { score: qtyFit,    label: factorLabel(qtyFit)    },
      price:     { score: priceFit,  label: factorLabel(priceFit)  },
      location:  { score: locFit,    label: factorLabel(locFit)    },
      demand:    { score: demandFit, label: factorLabel(demandFit) },
    },
    reasons: buildMatchReasons(catFit, qtyFit, priceFit, locFit, demandFit),
  };
}

// ── Match buyers to inventory ────────────────────────────────────
export function matchBuyersToInventory(inventory, topN = 8) {
  const results = BUYERS.map(buyer => {
    const match = computeMatchScore(inventory, buyer);
    return {
      buyer,
      matchScore: match.score,
      factors: match.factors,
      reasons: match.reasons,
      demandLevel: buyer.demandLevel,
      priceFit: match.factors.price.label,
      quantityFit: match.factors.quantity.label,
    };
  });

  return results
    .filter(r => r.matchScore >= 40)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, topN);
}

// ── Match inventory to buyer demand ─────────────────────────────
// Used by /demand (buyer-facing) to find matching products
export function matchInventoryToDemand(demandReq, inventoryList) {
  const results = inventoryList.map(inv => {
    const pseudoBuyer = {
      demandCategories: [demandReq.productCategory],
      typicalQuantity:  { min: Number(demandReq.requiredQuantity) * 0.5, max: Number(demandReq.requiredQuantity) * 2 },
      preferredPriceRange: {
        min: Number(demandReq.targetPriceMin) || 0,
        max: Number(demandReq.targetPriceMax) || Infinity,
      },
      locationPreference: demandReq.preferredLocation || 'Pan India',
      demandLevel: DEMAND_LEVEL.HIGH,
    };
    const match = computeMatchScore(inv, pseudoBuyer);

    // Condition filter
    if (demandReq.conditionPreference && demandReq.conditionPreference !== 'All') {
      if (inv.condition !== demandReq.conditionPreference) return null;
    }

    return { inventory: inv, matchScore: match.score, factors: match.factors, reasons: match.reasons };
  });

  return results
    .filter(Boolean)
    .filter(r => r.matchScore >= 30)
    .sort((a, b) => b.matchScore - a.matchScore);
}

// ── Market demand intelligence (per inventory) ───────────────────
export function getMarketIntelligence(inventory) {
  const cat = inventory?.category || '';

  const HIGH_DEMAND_CATS = ['Industrial Machinery', 'Electrical & Electronics', 'Chemicals & Polymers'];
  const MED_DEMAND_CATS  = ['Metals & Raw Materials', 'Automotive Components', 'Construction & Infrastructure', 'IT Equipment'];

  const demandLevel  = HIGH_DEMAND_CATS.includes(cat) ? 'High' : MED_DEMAND_CATS.includes(cat) ? 'Medium' : 'Low';
  const demandTrend  = demandLevel === 'High' ? 'Increasing' : demandLevel === 'Medium' ? 'Stable' : 'Declining';
  const coveragePct  = demandLevel === 'High' ? 78 : demandLevel === 'Medium' ? 52 : 31;

  const INDUSTRY_MAP = {
    'Industrial Machinery':       ['Industrial Distributors', 'EPC Companies', 'MRO Services', 'Equipment Dealers'],
    'Electrical & Electronics':   ['Electrical Contractors', 'Retail Distributors', 'IT Resellers', 'Construction Companies'],
    'Chemicals & Polymers':       ['Polymer Manufacturers', 'Packaging Companies', 'Chemical Distributors'],
    'Metals & Raw Materials':     ['Metal Traders', 'Fabricators', 'Construction Companies'],
    'Furniture & Office Equipment': ['Corporate Offices', 'Trading Companies', 'Retail Chains'],
    'IT Equipment':               ['IT Resellers', 'Corporate Buyers', 'Educational Institutions'],
  };

  const GEO_MAP = {
    'Industrial Machinery':       ['Delhi NCR', 'Gujarat', 'Maharashtra', 'Karnataka', 'Tamil Nadu'],
    'Electrical & Electronics':   ['Gujarat', 'Maharashtra', 'Delhi NCR', 'Punjab'],
    'Chemicals & Polymers':       ['Gujarat', 'Maharashtra', 'Rajasthan'],
    'Furniture & Office Equipment': ['Delhi NCR', 'Mumbai', 'Bengaluru', 'Chennai'],
    'IT Equipment':               ['Bengaluru', 'Delhi NCR', 'Mumbai', 'Hyderabad'],
  };

  const DEMAND_SCORES = {
    'Industrial Machinery':         { thisWeek: 87, lastWeek: 78, industry: 82, geography: 91 },
    'Electrical & Electronics':     { thisWeek: 79, lastWeek: 75, industry: 76, geography: 84 },
    'Chemicals & Polymers':         { thisWeek: 73, lastWeek: 68, industry: 70, geography: 65 },
    'Furniture & Office Equipment': { thisWeek: 58, lastWeek: 62, industry: 55, geography: 60 },
    'IT Equipment':                 { thisWeek: 65, lastWeek: 60, industry: 68, geography: 72 },
  };

  return {
    demandLevel,
    demandTrend,
    coveragePct,
    relevantIndustries: INDUSTRY_MAP[cat] || ['Industrial Distributors', 'General Traders', 'Equipment Dealers'],
    geographicDemand:   GEO_MAP[cat]      || ['Delhi NCR', 'Mumbai', 'Bengaluru'],
    demandScores: DEMAND_SCORES[cat]      || { thisWeek: 55, lastWeek: 50, industry: 58, geography: 52 },
    disclaimer: 'Demand Intelligence is based on mock data and platform activity patterns. This is not a real-time market feed.',
  };
}

// ── Target buyer segments (per inventory) ───────────────────────
export function getTargetSegments(inventory) {
  const cat = inventory?.category || '';

  const SEGMENTS = {
    'Industrial Machinery': [
      { name: 'Industrial Distributors', demand: DEMAND_LEVEL.HIGH, typicalOrder: '50–200 units', priceSensitivity: 'Medium', channel: 'Direct B2B', match: 92 },
      { name: 'EPC Companies',          demand: DEMAND_LEVEL.HIGH, typicalOrder: '20–100 units', priceSensitivity: 'Low',    channel: 'RFQ',       match: 87 },
      { name: 'Equipment Dealers',       demand: DEMAND_LEVEL.MEDIUM, typicalOrder: '5–25 units', priceSensitivity: 'High',   channel: 'Bulk Offer', match: 78 },
      { name: 'MRO Services',            demand: DEMAND_LEVEL.HIGH, typicalOrder: '10–50 units', priceSensitivity: 'Medium', channel: 'Direct B2B', match: 81 },
    ],
    'Electrical & Electronics': [
      { name: 'Electrical Distributors', demand: DEMAND_LEVEL.HIGH, typicalOrder: '100–500 units', priceSensitivity: 'High',   channel: 'Bulk Offer', match: 88 },
      { name: 'Retail Distributors',     demand: DEMAND_LEVEL.HIGH, typicalOrder: '200–1000 units', priceSensitivity: 'High',  channel: 'Bulk Offer', match: 84 },
      { name: 'Construction Companies',  demand: DEMAND_LEVEL.MEDIUM, typicalOrder: '50–200 units', priceSensitivity: 'Low',   channel: 'RFQ',       match: 70 },
    ],
    'Chemicals & Polymers': [
      { name: 'Polymer Manufacturers',   demand: DEMAND_LEVEL.HIGH,   typicalOrder: '200–2000 kg',  priceSensitivity: 'High',   channel: 'RFQ',        match: 91 },
      { name: 'Packaging Companies',     demand: DEMAND_LEVEL.MEDIUM, typicalOrder: '100–500 kg',   priceSensitivity: 'High',   channel: 'Bulk Offer', match: 74 },
    ],
    'Furniture & Office Equipment': [
      { name: 'Trading Companies',       demand: DEMAND_LEVEL.MEDIUM, typicalOrder: '20–100 units', priceSensitivity: 'High',   channel: 'Direct B2B', match: 80 },
      { name: 'Corporate Buyers',        demand: DEMAND_LEVEL.LOW,    typicalOrder: '50–200 units', priceSensitivity: 'Low',    channel: 'RFQ',        match: 65 },
    ],
  };

  return SEGMENTS[cat] || [
    { name: 'General Distributors', demand: DEMAND_LEVEL.MEDIUM, typicalOrder: '10–100 units', priceSensitivity: 'Medium', channel: 'Direct B2B', match: 60 },
    { name: 'Export Traders',       demand: DEMAND_LEVEL.LOW,    typicalOrder: '100–500 units', priceSensitivity: 'High',   channel: 'Bulk Offer', match: 50 },
  ];
}

// ── Matching summary (counts) ─────────────────────────────────────
export function getMatchingSummary(inventory) {
  const matches = matchBuyersToInventory(inventory);
  const highFit = matches.filter(m => m.matchScore >= 80).length;
  const intel = getMarketIntelligence(inventory);

  return {
    potentialBuyers: matches.length + 16, // Expanded mock count
    highFitBuyers:   highFit + 2,
    activeDemand:    intel.demandLevel === 'High' ? 14 : intel.demandLevel === 'Medium' ? 8 : 3,
    demandCoverage:  intel.coveragePct,
    topMatch:        matches[0] || null,
  };
}

// ── Seed inventory mock (for buyer demand matching) ──────────────
// Returns a lite version of inventory for /demand page matching
export function getMockInventoryForDemand() {
  return [
    {
      id: 'inv_001',
      title: 'Industrial Hydraulic Pumps',
      sku: 'HYD-2048',
      category: 'Industrial Machinery',
      subcategory: 'Pumps',
      brand: 'Bosch Rexroth',
      condition: 'New / Unused',
      quantity: 50,
      pricePerUnit: 125000,
      location: 'Noida, UP',
      ageInDays: 142,
      sellerId: 'seller_001',
      sellerName: 'KSB India Pvt. Ltd.',
      images: ['https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=400&q=80'],
    },
    {
      id: 'inv_002',
      title: 'CNC Machining Centre (Used)',
      sku: 'CNC-MH-08',
      category: 'Industrial Machinery',
      subcategory: 'CNC Equipment',
      brand: 'Yamazaki Mazak',
      condition: 'Used',
      quantity: 5,
      pricePerUnit: 2400000,
      location: 'Noida, UP',
      ageInDays: 98,
      sellerId: 'seller_001',
      sellerName: 'KSB India Pvt. Ltd.',
      images: ['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=400&q=80'],
    },
    {
      id: 'inv_003',
      title: 'LED Panel Lights (300 units)',
      sku: 'LED-PNL-300',
      category: 'Electrical & Electronics',
      subcategory: 'Lighting',
      brand: 'Phillips',
      condition: 'Open Box',
      quantity: 300,
      pricePerUnit: 900,
      location: 'Noida, UP',
      ageInDays: 67,
      sellerId: 'seller_001',
      sellerName: 'KSB India Pvt. Ltd.',
      images: ['https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=400&q=80'],
    },
    {
      id: 'inv_004',
      title: 'Office Workstations (100 units)',
      sku: 'WS-OFF-100',
      category: 'Furniture & Office Equipment',
      subcategory: 'Workstations',
      brand: 'Herman Miller',
      condition: 'Used',
      quantity: 100,
      pricePerUnit: 5600,
      location: 'Noida, UP',
      ageInDays: 78,
      sellerId: 'seller_001',
      sellerName: 'KSB India Pvt. Ltd.',
      images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&q=80'],
    },
    {
      id: 'inv_005',
      title: 'Plastic Granules PP Grade',
      sku: 'PP-GR-500',
      category: 'Chemicals & Polymers',
      subcategory: 'Plastic Granules',
      brand: 'IOCL',
      condition: 'New / Unused',
      quantity: 500,
      pricePerUnit: 370,
      location: 'Noida, UP',
      ageInDays: 34,
      sellerId: 'seller_001',
      sellerName: 'KSB India Pvt. Ltd.',
      images: ['https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&q=80'],
    },
    {
      id: 'inv_006',
      title: 'Heavy Duty Industrial Motors',
      sku: 'MTR-HD-50',
      category: 'Industrial Machinery',
      subcategory: 'Motors',
      brand: 'Siemens',
      condition: 'New / Unused',
      quantity: 30,
      pricePerUnit: 85000,
      location: 'Mumbai, MH',
      ageInDays: 115,
      sellerId: 'seller_002',
      sellerName: 'Vedanta Engineering Works',
      images: ['https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=400&q=80'],
    },
    {
      id: 'inv_007',
      title: 'Stainless Steel Sheets (Grade 304)',
      sku: 'SS-304-2T',
      category: 'Metals & Raw Materials',
      subcategory: 'Steel',
      brand: 'SAIL',
      condition: 'New / Unused',
      quantity: 200,
      pricePerUnit: 9200,
      location: 'Jamshedpur, JH',
      ageInDays: 56,
      sellerId: 'seller_003',
      sellerName: 'Eastern Steel Traders',
      images: ['https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=400&q=80'],
    },
    {
      id: 'inv_008',
      title: 'IT Server Racks (Refurbished)',
      sku: 'SRV-RK-20',
      category: 'IT Equipment',
      subcategory: 'Data Centre',
      brand: 'Dell',
      condition: 'Refurbished',
      quantity: 20,
      pricePerUnit: 45000,
      location: 'Bengaluru, KA',
      ageInDays: 88,
      sellerId: 'seller_004',
      sellerName: 'TechReclaim Solutions',
      images: ['https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&q=80'],
    },
  ];
}
