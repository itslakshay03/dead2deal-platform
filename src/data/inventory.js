// Dead2Deal — Seller Inventory Data Layer (Phase 6)
// Mock inventory for the authenticated seller (seller_001 / Kaveri Pump Systems Pvt. Ltd.)
// Compatible with src/data/products.js data model.
// localStorage key: dead2deal_inventory

import { CONDITIONS, LISTING_STATUS } from './products.js';

export { CONDITIONS };

export const INVENTORY_STATUS = {
  ACTIVE:   'Active',
  DRAFT:    'Draft',
  AT_RISK:  'At Risk',
  SOLD:     'Sold',
};

export const RECOVERY_OPPORTUNITY = {
  HIGH:   'High',
  MEDIUM: 'Medium',
  LOW:    'Low',
};

export const INVENTORY_CATEGORIES = [
  'Industrial Machinery',
  'Electrical & Electronics',
  'Electrical Components',
  'Metals & Raw Materials',
  'Chemicals & Polymers',
  'Packaging Materials',
  'Automotive Components',
  'Furniture & Office Equipment',
  'Pharmaceuticals',
  'Textiles & Apparel',
  'Food & Beverages',
  'Construction & Infrastructure',
  'IT Equipment',
  'Other',
];

export const UNITS = [
  'Units', 'Pieces', 'Sets', 'Kg', 'Tonnes', 'Litres',
  'Metres', 'Boxes', 'Rolls', 'Pallets', 'Pairs',
];

// ── Seed inventory for seller_001 ──────────────────────────────
// Mirrors products.js listings that belong to seller_001
export const SEED_INVENTORY = [
  {
    id: 'inv_001',
    productId: 'prod_001',
    sellerId: 'seller_001',
    title: 'Industrial Hydraulic Pumps',
    sku: 'HYD-2048',
    category: 'Industrial Machinery',
    subcategory: 'Pumps',
    brand: 'Bhavya Auto Systems Rexroth',
    model: 'A10VSO',
    description: 'Surplus industrial hydraulic pumps from project cancellation. Stored in climate-controlled warehouse.',
    location: 'Noida, UP',
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Unused, in original sealed packaging.',
    quantity: 50,
    unit: 'Units',
    moq: 10,
    pricePerUnit: 840000,
    currency: 'INR',
    status: INVENTORY_STATUS.AT_RISK,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.HIGH,
    ageInDays: 142,
    listedOn: '2024-04-23',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: {
      demand: 'High',
      recommendedPriceMin: 780000,
      recommendedPriceMax: 900000,
      buyerSegments: ['Industrial Distributors', 'EPC Companies', 'Plant Operators'],
      lotSize: '10–50 units',
      salesChannel: 'Direct B2B',
      deadStockRisk: 'Medium',
      recoveryStrategy: 'Split into smaller lots and target regional industrial distributors in Maharashtra and Gujarat.',
    },
  },
  {
    id: 'inv_002',
    productId: 'prod_002',
    sellerId: 'seller_001',
    title: 'CNC Machining Centre (Used)',
    sku: 'CNC-MH-08',
    category: 'Industrial Machinery',
    subcategory: 'CNC Equipment',
    brand: 'Yamazaki Mazak',
    model: 'VARIAXIS i-700',
    description: 'Used CNC machining centre from plant upgrade. Fully operational, recently serviced.',
    location: 'Noida, UP',
    condition: CONDITIONS.USED,
    conditionNote: 'Used, fully operational. Service records available.',
    quantity: 5,
    unit: 'Units',
    moq: 1,
    pricePerUnit: 2400000,
    currency: 'INR',
    status: INVENTORY_STATUS.ACTIVE,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.HIGH,
    ageInDays: 98,
    listedOn: '2024-06-06',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
  {
    id: 'inv_003',
    productId: 'prod_003',
    sellerId: 'seller_001',
    title: 'LED Panel Lights (300 units)',
    sku: 'LED-PNL-300',
    category: 'Electrical & Electronics',
    subcategory: 'Lighting',
    brand: 'Copperline',
    model: '40W Panel Pro',
    description: 'Surplus LED panel lights from office fitout cancellation. Original sealed boxes.',
    location: 'Noida, UP',
    condition: CONDITIONS.OPEN_BOX,
    conditionNote: 'Open box. Packaging opened for inspection, product unused.',
    quantity: 300,
    unit: 'Units',
    moq: 20,
    pricePerUnit: 900,
    currency: 'INR',
    status: INVENTORY_STATUS.ACTIVE,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.MEDIUM,
    ageInDays: 67,
    listedOn: '2024-07-07',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
  {
    id: 'inv_004',
    productId: 'prod_004',
    sellerId: 'seller_001',
    title: 'Office Workstations (100 units)',
    sku: 'FURN-WS-100',
    category: 'Furniture & Office Equipment',
    subcategory: 'Workstations',
    brand: 'Goverdhan',
    model: 'Interio WT-90',
    description: 'Surplus office workstations from corporate office relocation. Minor cosmetic marks.',
    location: 'Noida, UP',
    condition: CONDITIONS.USED,
    conditionNote: 'Used. Normal office wear. Structurally sound.',
    quantity: 100,
    unit: 'Units',
    moq: 10,
    pricePerUnit: 5600,
    currency: 'INR',
    status: INVENTORY_STATUS.ACTIVE,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.MEDIUM,
    ageInDays: 78,
    listedOn: '2024-06-26',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
  {
    id: 'inv_005',
    productId: null,
    sellerId: 'seller_001',
    title: 'Plastic Granules (PP Grade)',
    sku: 'RAW-PP-500',
    category: 'Chemicals & Polymers',
    subcategory: 'Polymers',
    brand: 'Reliant Polymers',
    model: 'PP H110MA',
    description: 'Surplus polypropylene granules from cancelled production batch. In sealed HDPE bags.',
    location: 'Noida, UP',
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Unused, in original sealed HDPE bags. Manufactured Sept 2024.',
    quantity: 500,
    unit: 'Kg',
    moq: 50,
    pricePerUnit: 320,
    currency: 'INR',
    status: INVENTORY_STATUS.ACTIVE,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.LOW,
    ageInDays: 34,
    listedOn: '2024-09-01',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
  {
    id: 'inv_006',
    productId: null,
    sellerId: 'seller_001',
    title: 'Electric Motor Set (Draft)',
    sku: 'MOT-EM-22',
    category: 'Electrical Components',
    subcategory: 'Motors',
    brand: 'Arcline',
    model: 'M3BP 132',
    description: 'Draft listing — 22kW electric motors from production line replacement.',
    location: 'Noida, UP',
    condition: CONDITIONS.USED,
    conditionNote: 'Used, tested operational.',
    quantity: 12,
    unit: 'Units',
    moq: 2,
    pricePerUnit: 45000,
    currency: 'INR',
    status: INVENTORY_STATUS.DRAFT,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.MEDIUM,
    ageInDays: 12,
    listedOn: '2024-09-23',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
  {
    id: 'inv_007',
    productId: null,
    sellerId: 'seller_001',
    title: 'Packaging Machinery (SOLD)',
    sku: 'PKG-MCH-01',
    category: 'Packaging Materials',
    subcategory: 'Machinery',
    brand: 'Bhavya Auto Systems Packaging',
    model: 'SVE 2520',
    description: 'Sold packaging line equipment.',
    location: 'Noida, UP',
    condition: CONDITIONS.USED,
    conditionNote: 'Used, sold as-is.',
    quantity: 2,
    unit: 'Units',
    moq: 1,
    pricePerUnit: 320000,
    currency: 'INR',
    status: INVENTORY_STATUS.SOLD,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.LOW,
    ageInDays: 214,
    listedOn: '2024-03-04',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
  {
    id: 'inv_008',
    productId: null,
    sellerId: 'seller_001',
    title: 'Steel Frame Structures',
    sku: 'STL-FRM-40',
    category: 'Metals & Raw Materials',
    subcategory: 'Steel',
    brand: 'TATA Steel',
    model: 'MS Frame 40x40',
    description: 'Surplus MS steel frames from cancelled shed project.',
    location: 'Noida, UP',
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'New, unused. Stored outdoors, surface dust expected.',
    quantity: 200,
    unit: 'Units',
    moq: 20,
    pricePerUnit: 1800,
    currency: 'INR',
    status: INVENTORY_STATUS.AT_RISK,
    recoveryOpportunity: RECOVERY_OPPORTUNITY.MEDIUM,
    ageInDays: 186,
    listedOn: '2024-03-18',
    photos: [],
    video: null,
    invoice: null,
    documents: [],
    intelligence: null,
  },
];

// ── localStorage helpers ──────────────────────────────────────────
const STORAGE_KEY = 'dead2deal_inventory';

export function loadInventory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* fall through */ }
  // First load: seed from static data
  saveInventory(SEED_INVENTORY);
  return SEED_INVENTORY;
}

export function saveInventory(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch { /* ignore */ }
}

export function addInventoryItem(item) {
  const current = loadInventory();
  const updated = [item, ...current];
  saveInventory(updated);
  return updated;
}

export function updateInventoryItem(id, changes) {
  const current = loadInventory();
  const updated = current.map(item => item.id === id ? { ...item, ...changes } : item);
  saveInventory(updated);
  return updated;
}

export function deleteInventoryItem(id) {
  const current = loadInventory();
  const updated = current.filter(item => item.id !== id);
  saveInventory(updated);
  return updated;
}

// Generate a new mock ID
export function newInventoryId() {
  return `inv_${Date.now()}`;
}

// ── Mock Inventory Intelligence ──────────────────────────────────
// NOT a real AI. Returns curated mock data based on category.
export function generateMockIntelligence(formData) {
  const category = formData.category || '';
  const price = Number(formData.pricePerUnit) || 0;

  const templates = {
    'Industrial Machinery':      { demand: 'High',   risk: 'Medium', opp: 'High',   segment: ['Industrial Distributors', 'EPC Companies', 'Plant Operators'], channel: 'Direct B2B', strategy: 'Target regional industrial distributors. Split into smaller lots to widen buyer pool.' },
    'Electrical & Electronics':  { demand: 'High',   risk: 'Low',    opp: 'High',   segment: ['Electronics Traders', 'Repair Workshops', 'OEM Buyers'],        channel: 'B2B Marketplace', strategy: 'List on B2B marketplace with detailed specs. Electronics have high resale demand.' },
    'Electrical Components':     { demand: 'High',   risk: 'Low',    opp: 'High',   segment: ['Panel Builders', 'Electrical Contractors', 'Distributors'],     channel: 'Direct B2B', strategy: 'Offer in small lots to panel builders and electrical contractors.' },
    'Chemicals & Polymers':      { demand: 'Medium', risk: 'High',   opp: 'Medium', segment: ['Plastic Processors', 'Compounders', 'Recyclers'],                channel: 'Broker Network', strategy: 'Act quickly — polymers have shelf-life risk. Contact recyclers if no buyers found.' },
    'Furniture & Office Equipment': { demand: 'Medium', risk: 'Medium', opp: 'Medium', segment: ['Corporate Buyers', 'Refurbishers', 'NGOs'],                  channel: 'Direct B2B', strategy: 'Bundle items for bulk corporate buyers or refurbishers.' },
    'Metals & Raw Materials':    { demand: 'Medium', risk: 'Low',    opp: 'Medium', segment: ['Fabricators', 'Traders', 'Construction Companies'],              channel: 'Broker Network', strategy: 'Use a materials broker to reach fabricators. Metals hold value over time.' },
    'Packaging Materials':       { demand: 'Low',    risk: 'Medium', opp: 'Low',    segment: ['Packaging Companies', 'FMCG Companies', 'Distributors'],         channel: 'Direct B2B', strategy: 'List in bulk. Packaging demand is stable but competitive.' },
  };

  const t = templates[category] || {
    demand: 'Medium', risk: 'Medium', opp: 'Medium',
    segment: ['Industrial Buyers', 'Distributors', 'Traders'],
    channel: 'B2B Marketplace',
    strategy: 'List on the marketplace with detailed product information and competitive pricing.',
  };

  const minPrice = Math.round(price * 0.85);
  const maxPrice = Math.round(price * 1.05);

  return {
    demand: t.demand,
    recommendedPriceMin: minPrice,
    recommendedPriceMax: maxPrice,
    buyerSegments: t.segment,
    lotSize: '10–50 units',
    salesChannel: t.channel,
    deadStockRisk: t.risk,
    recoveryOpportunity: t.opp,
    recoveryStrategy: t.strategy,
    disclaimer: 'Prototype recommendations — not real AI predictions. For guidance only.',
  };
}


// ── API ↔ screen vocabulary ──────────────────────────────────────────
// The API stores the standard condition and status codes; these screens show friendlier
// labels. One mapping, used by both directions, so the two never drift.
export const API_STATUS_TO_LABEL = { ACTIVE: 'Active', DRAFT: 'Draft', AT_RISK: 'At Risk', SOLD: 'Sold' };
export const API_CONDITION_TO_LABEL = { NEW_UNUSED: 'New / Unused', OPEN_BOX: 'Open Box', USED: 'Used', REFURBISHED: 'Refurbished' };
export const LABEL_STATUS_TO_API = Object.fromEntries(Object.entries(API_STATUS_TO_LABEL).map(([api, label]) => [label, api]));
export const LABEL_CONDITION_TO_API = Object.fromEntries(Object.entries(API_CONDITION_TO_LABEL).map(([api, label]) => [label, api]));

const daysSince = (value) => {
  if (!value) return 0;
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 86400000));
};

/**
 * Turns a listing from the API into the shape these screens render.
 * Pure function: no fetch, no localStorage.
 */
export function mapApiInventoryItem(item) {
  if (!item) return null;
  const listedAt = item.listedAt || item.createdAt || null;
  return {
    id: item.id,
    title: item.title || item.productName || '',
    productName: item.productName || item.title || '',
    sku: item.sku || '',
    category: item.category || '',
    description: item.description || '',
    quantity: Number(item.quantity || 0),
    pricePerUnit: Number(item.listingPrice ?? item.unitPrice ?? 0),
    referencePrice: item.originalPrice != null ? Number(item.originalPrice) : null,
    minPrice: item.minPrice != null ? Number(item.minPrice) : null,
    moq: Number(item.moq || 1),
    unit: item.unit || 'Units',
    condition: API_CONDITION_TO_LABEL[item.condition] || item.condition || '',
    status: API_STATUS_TO_LABEL[item.status] || item.status || '',
    location: item.locationCity || '',
    locationState: item.locationState || '',
    brand: item.brand || '',
    model: item.model || '',
    photos: Array.isArray(item.images) ? item.images : [],
    listedOn: listedAt ? new Date(listedAt).toISOString().slice(0, 10) : '',
    ageInDays: daysSince(listedAt),
    sellerId: item.sellerId || null,
  };
}
