// Dead2Deal — Notifications Data Layer (Phase 10)
// Frontend prototype notification system.
// LocalStorage key: dead2deal_notifications
// Architecture: designed so a real notification service can replace seed data + CRUD functions.
//
// Each notification: { id, userId, role, type, category, title, description,
//   timestamp, read, relatedType, relatedId, actionLabel, actionPath, meta }

// ── Event type constants ───────────────────────────────────────────
export const NOTIF_TYPE = {
  // Transactions
  RFQ_RECEIVED:         'RFQ_RECEIVED',
  RFQ_SUBMITTED:        'RFQ_SUBMITTED',
  OFFER_RECEIVED:       'OFFER_RECEIVED',
  OFFER_SUBMITTED:      'OFFER_SUBMITTED',
  COUNTER_OFFER_RECEIVED: 'COUNTER_OFFER_RECEIVED',
  COUNTER_OFFER_SENT:   'COUNTER_OFFER_SENT',
  OFFER_ACCEPTED:       'OFFER_ACCEPTED',
  OFFER_REJECTED:       'OFFER_REJECTED',
  DEAL_ACCEPTED:        'DEAL_ACCEPTED',
  // Inventory
  INVENTORY_LIVE:       'INVENTORY_LIVE',
  INVENTORY_SOLD:       'INVENTORY_SOLD',
  INVENTORY_AGEING:     'INVENTORY_AGEING',
  INVENTORY_AT_RISK:    'INVENTORY_AT_RISK',
  // Intelligence
  BUYER_MATCH:          'BUYER_MATCH',
  DEMAND_OPPORTUNITY:   'DEMAND_OPPORTUNITY',
  RECOVERY_OPPORTUNITY: 'RECOVERY_OPPORTUNITY',
  PRICING_OPPORTUNITY:  'PRICING_OPPORTUNITY',
  // System
  WELCOME:              'WELCOME',
  PROFILE_UPDATE:       'PROFILE_UPDATE',
  SYSTEM_NOTICE:        'SYSTEM_NOTICE',
};

export const NOTIF_CATEGORY = {
  TRANSACTION:  'Transactions',
  INVENTORY:    'Inventory',
  INTELLIGENCE: 'Intelligence',
  SYSTEM:       'System',
};

export const TYPE_TO_CATEGORY = {
  RFQ_RECEIVED:           'Transactions',
  RFQ_SUBMITTED:          'Transactions',
  OFFER_RECEIVED:         'Transactions',
  OFFER_SUBMITTED:        'Transactions',
  COUNTER_OFFER_RECEIVED: 'Transactions',
  COUNTER_OFFER_SENT:     'Transactions',
  OFFER_ACCEPTED:         'Transactions',
  OFFER_REJECTED:         'Transactions',
  DEAL_ACCEPTED:          'Transactions',
  INVENTORY_LIVE:         'Inventory',
  INVENTORY_SOLD:         'Inventory',
  INVENTORY_AGEING:       'Inventory',
  INVENTORY_AT_RISK:      'Inventory',
  BUYER_MATCH:            'Intelligence',
  DEMAND_OPPORTUNITY:     'Intelligence',
  RECOVERY_OPPORTUNITY:   'Intelligence',
  PRICING_OPPORTUNITY:    'Intelligence',
  WELCOME:                'System',
  PROFILE_UPDATE:         'System',
  SYSTEM_NOTICE:          'System',
};

// Icon + color map for notification types
export const TYPE_META = {
  RFQ_RECEIVED:           { icon: '📋', color: '#0284c7', label: 'RFQ Received' },
  RFQ_SUBMITTED:          { icon: '📤', color: '#0284c7', label: 'RFQ Submitted' },
  OFFER_RECEIVED:         { icon: '💼', color: '#7c3aed', label: 'Offer Received' },
  OFFER_SUBMITTED:        { icon: '📨', color: '#7c3aed', label: 'Offer Submitted' },
  COUNTER_OFFER_RECEIVED: { icon: '🔄', color: '#d97706', label: 'Counter Offer' },
  COUNTER_OFFER_SENT:     { icon: '🔄', color: '#d97706', label: 'Counter Offer Sent' },
  OFFER_ACCEPTED:         { icon: '✅', color: '#059669', label: 'Offer Accepted' },
  OFFER_REJECTED:         { icon: '❌', color: '#dc2626', label: 'Offer Rejected' },
  DEAL_ACCEPTED:          { icon: '🤝', color: '#059669', label: 'Deal Accepted' },
  INVENTORY_LIVE:         { icon: '🟢', color: '#059669', label: 'Listing Live' },
  INVENTORY_SOLD:         { icon: '🏷️', color: '#059669', label: 'Inventory Sold' },
  INVENTORY_AGEING:       { icon: '⏰', color: '#d97706', label: 'Ageing Alert' },
  INVENTORY_AT_RISK:      { icon: '⚠️', color: '#dc2626', label: 'At-Risk Inventory' },
  BUYER_MATCH:            { icon: '🎯', color: '#059669', label: 'Buyer Match' },
  DEMAND_OPPORTUNITY:     { icon: '📈', color: '#0284c7', label: 'Demand Opportunity' },
  RECOVERY_OPPORTUNITY:   { icon: '💡', color: '#7c3aed', label: 'Recovery Opportunity' },
  PRICING_OPPORTUNITY:    { icon: '💰', color: '#d97706', label: 'Pricing Opportunity' },
  WELCOME:                { icon: '👋', color: '#059669', label: 'Welcome' },
  PROFILE_UPDATE:         { icon: '👤', color: '#6b7280', label: 'Profile' },
  SYSTEM_NOTICE:          { icon: 'ℹ️', color: '#6b7280', label: 'System' },
};

// ── Seed data — seller (user_seller_001) ──────────────────────────
const SELLER_SEED = [
  {
    id: 'sn_001', userId: 'user_seller_001', role: 'seller',
    type: 'RFQ_RECEIVED', category: 'Transactions',
    title: 'New RFQ Received',
    description: 'BuildRight Infrastructure Pvt. Ltd. sent an RFQ for Industrial Hydraulic Pump (100 units).',
    timestamp: new Date(Date.now() - 2   * 60 * 1000).toISOString(), // 2 min ago
    read: false, relatedType: 'offer', relatedId: 'rfq_002',
    actionLabel: 'View RFQ', actionPath: '/offers/rfq_002',
    meta: { company: 'BuildRight Infrastructure Pvt. Ltd.', product: 'Industrial Hydraulic Pump', quantity: 100 },
  },
  {
    id: 'sn_002', userId: 'user_seller_001', role: 'seller',
    type: 'COUNTER_OFFER_RECEIVED', category: 'Transactions',
    title: 'Counter Offer Received',
    description: 'Alpha Industrial Distributors countered your offer on CNC Machining Centre at ₹9,80,000.',
    timestamp: new Date(Date.now() - 18  * 60 * 1000).toISOString(),
    read: false, relatedType: 'offer', relatedId: 'rfq_001',
    actionLabel: 'View Offer', actionPath: '/offers/rfq_001',
    meta: { company: 'Alpha Industrial Distributors', product: 'CNC Machining Centre (Used)' },
  },
  {
    id: 'sn_003', userId: 'user_seller_001', role: 'seller',
    type: 'BUYER_MATCH', category: 'Intelligence',
    title: 'New Buyer Match Found',
    description: 'BuildRight Infrastructure Pvt. Ltd. is a 92% commercial match for Industrial Hydraulic Pump.',
    timestamp: new Date(Date.now() - 45  * 60 * 1000).toISOString(),
    read: false, relatedType: 'buyer', relatedId: 'buyer_001',
    actionLabel: 'View Buyer', actionPath: '/buyer-matching/buyer_001',
    meta: { company: 'BuildRight Infrastructure Pvt. Ltd.', matchScore: 92, product: 'Industrial Hydraulic Pump' },
  },
  {
    id: 'sn_004', userId: 'user_seller_001', role: 'seller',
    type: 'INVENTORY_AGEING', category: 'Inventory',
    title: 'Inventory Ageing Alert',
    description: 'Industrial Hydraulic Pump batch (SKU: HYD-2048) has been listed for 142 days without a completed transaction.',
    timestamp: new Date(Date.now() - 2   * 60 * 60 * 1000).toISOString(),
    read: false, relatedType: 'inventory', relatedId: 'inv_001',
    actionLabel: 'View Inventory', actionPath: '/inventory',
    meta: { product: 'Industrial Hydraulic Pump', sku: 'HYD-2048', days: 142 },
  },
  {
    id: 'sn_005', userId: 'user_seller_001', role: 'seller',
    type: 'OFFER_RECEIVED', category: 'Transactions',
    title: 'New Offer Received',
    description: 'Sharma & Sons Trading Co. made a direct offer of ₹3,40,000 for Office Workstations (30 units).',
    timestamp: new Date(Date.now() - 3   * 60 * 60 * 1000).toISOString(),
    read: false, relatedType: 'offer', relatedId: 'ofr_004',
    actionLabel: 'View Offer', actionPath: '/offers/ofr_004',
    meta: { company: 'Sharma & Sons Trading Co.', product: 'Office Workstations', offerValue: 340000 },
  },
  {
    id: 'sn_006', userId: 'user_seller_001', role: 'seller',
    type: 'RECOVERY_OPPORTUNITY', category: 'Intelligence',
    title: 'Recovery Opportunity Detected',
    description: '3 inventory items have strong recovery potential. Expanding buyer outreach may recover ₹5.4L.',
    timestamp: new Date(Date.now() - 5   * 60 * 60 * 1000).toISOString(),
    read: false, relatedType: 'analytics', relatedId: null,
    actionLabel: 'View Analytics', actionPath: '/analytics',
    meta: { itemCount: 3, potential: 540000 },
  },
  {
    id: 'sn_007', userId: 'user_seller_001', role: 'seller',
    type: 'DEAL_ACCEPTED', category: 'Transactions',
    title: 'Deal Accepted',
    description: 'Alpha Industrial Distributors accepted the deal for CNC Machining Centre (Used) — ₹21.0L recovered.',
    timestamp: new Date(Date.now() - 1   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'offer', relatedId: 'rfq_001',
    actionLabel: 'View Deal', actionPath: '/offers/rfq_001',
    meta: { company: 'Alpha Industrial Distributors', product: 'CNC Machining Centre (Used)', recovered: 2100000 },
  },
  {
    id: 'sn_008', userId: 'user_seller_001', role: 'seller',
    type: 'INVENTORY_AT_RISK', category: 'Inventory',
    title: 'Dead Stock Risk Alert',
    description: 'Heavy Duty Industrial Motors (SKU: MTR-HD-50) has been flagged as a dead stock risk item. 121+ days inactive.',
    timestamp: new Date(Date.now() - 1   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'inventory', relatedId: 'inv_006',
    actionLabel: 'Review Inventory', actionPath: '/inventory',
    meta: { product: 'Heavy Duty Industrial Motors', sku: 'MTR-HD-50', days: 121 },
  },
  {
    id: 'sn_009', userId: 'user_seller_001', role: 'seller',
    type: 'PRICING_OPPORTUNITY', category: 'Intelligence',
    title: 'Pricing Opportunity',
    description: '12% of your active inventory is priced above the observed buyer demand range. Adjusting may accelerate recovery.',
    timestamp: new Date(Date.now() - 2   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'analytics', relatedId: null,
    actionLabel: 'View Analytics', actionPath: '/analytics',
    meta: {},
  },
  {
    id: 'sn_010', userId: 'user_seller_001', role: 'seller',
    type: 'INVENTORY_LIVE', category: 'Inventory',
    title: 'Inventory Listing Now Live',
    description: 'Your listing for Plastic Granules PP Grade (500 units) is now live on the Dead2Deal marketplace.',
    timestamp: new Date(Date.now() - 3   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'inventory', relatedId: 'inv_004',
    actionLabel: 'View Listing', actionPath: '/marketplace/inv_004',
    meta: { product: 'Plastic Granules PP Grade', quantity: 500 },
  },
  {
    id: 'sn_011', userId: 'user_seller_001', role: 'seller',
    type: 'INVENTORY_SOLD', category: 'Inventory',
    title: 'Inventory Sold',
    description: 'CNC Machining Centre (Used) — 2 units sold to Alpha Industrial Distributors at ₹21.0L.',
    timestamp: new Date(Date.now() - 4   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'offer', relatedId: 'rfq_001',
    actionLabel: 'View Recovery', actionPath: '/analytics/rec_001',
    meta: { product: 'CNC Machining Centre (Used)', quantity: 2, recovered: 2100000 },
  },
  {
    id: 'sn_012', userId: 'user_seller_001', role: 'seller',
    type: 'BUYER_MATCH', category: 'Intelligence',
    title: 'New Buyer Match Found',
    description: 'Metro Industrial Supply matches 85% commercially for Heavy Duty Industrial Motors.',
    timestamp: new Date(Date.now() - 5   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'buyer', relatedId: 'buyer_005',
    actionLabel: 'View Buyer', actionPath: '/buyer-matching/buyer_005',
    meta: { company: 'Metro Industrial Supply', matchScore: 85, product: 'Heavy Duty Industrial Motors' },
  },
  {
    id: 'sn_013', userId: 'user_seller_001', role: 'seller',
    type: 'OFFER_REJECTED', category: 'Transactions',
    title: 'Offer Rejected',
    description: 'NextGen Plastics Pvt. Ltd. declined the offer for Plastic Granules PP Grade.',
    timestamp: new Date(Date.now() - 6   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'offer', relatedId: 'ofr_003',
    actionLabel: 'View Offer', actionPath: '/offers/ofr_003',
    meta: { company: 'NextGen Plastics Pvt. Ltd.', product: 'Plastic Granules PP Grade' },
  },
  {
    id: 'sn_014', userId: 'user_seller_001', role: 'seller',
    type: 'WELCOME', category: 'System',
    title: 'Welcome to Dead2Deal',
    description: 'Your seller account is active. Start listing excess inventory to begin recovering value.',
    timestamp: new Date(Date.now() - 30  * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: null, relatedId: null,
    actionLabel: 'Add Inventory', actionPath: '/inventory/add',
    meta: {},
  },
];

// ── Seed data — buyer (user_buyer_001 / priya@buildright.in) ───────
const BUYER_SEED = [
  {
    id: 'bn_001', userId: 'user_buyer_001', role: 'buyer',
    type: 'RFQ_SUBMITTED', category: 'Transactions',
    title: 'RFQ Submitted',
    description: 'Your RFQ for Industrial Hydraulic Pump (100 units) has been submitted to KSB India Pvt. Ltd.',
    timestamp: new Date(Date.now() - 3   * 60 * 1000).toISOString(),
    read: false, relatedType: 'offer', relatedId: 'rfq_002',
    actionLabel: 'Track RFQ', actionPath: '/offers/rfq_002',
    meta: { product: 'Industrial Hydraulic Pump', quantity: 100, seller: 'KSB India Pvt. Ltd.' },
  },
  {
    id: 'bn_002', userId: 'user_buyer_001', role: 'buyer',
    type: 'COUNTER_OFFER_RECEIVED', category: 'Transactions',
    title: 'Counter Offer Received',
    description: 'KSB India Pvt. Ltd. responded to your RFQ with a counter offer of ₹8,40,000 per unit.',
    timestamp: new Date(Date.now() - 25  * 60 * 1000).toISOString(),
    read: false, relatedType: 'offer', relatedId: 'rfq_002',
    actionLabel: 'View Counter Offer', actionPath: '/offers/rfq_002',
    meta: { seller: 'KSB India Pvt. Ltd.', product: 'Industrial Hydraulic Pump', counterValue: 8400000 },
  },
  {
    id: 'bn_003', userId: 'user_buyer_001', role: 'buyer',
    type: 'INVENTORY_LIVE', category: 'Inventory',
    title: 'New Matching Inventory Available',
    description: 'Verified surplus inventory matching your procurement requirement is available: Industrial Hydraulic Pump.',
    timestamp: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
    read: false, relatedType: 'product', relatedId: 'inv_001',
    actionLabel: 'View Inventory', actionPath: '/marketplace/inv_001',
    meta: { product: 'Industrial Hydraulic Pump' },
  },
  {
    id: 'bn_004', userId: 'user_buyer_001', role: 'buyer',
    type: 'OFFER_ACCEPTED', category: 'Transactions',
    title: 'Offer Accepted',
    description: 'KSB India Pvt. Ltd. accepted your offer for CNC Machining Centre (Used) — deal confirmed at ₹21.0L.',
    timestamp: new Date(Date.now() - 1   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'offer', relatedId: 'rfq_001',
    actionLabel: 'View Deal', actionPath: '/offers/rfq_001',
    meta: { seller: 'KSB India Pvt. Ltd.', product: 'CNC Machining Centre (Used)', value: 2100000 },
  },
  {
    id: 'bn_005', userId: 'user_buyer_001', role: 'buyer',
    type: 'OFFER_REJECTED', category: 'Transactions',
    title: 'Offer Declined',
    description: 'Your offer for Plastic Granules PP Grade was declined. You may submit a revised offer.',
    timestamp: new Date(Date.now() - 3   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: 'offer', relatedId: 'ofr_003',
    actionLabel: 'View Offer', actionPath: '/offers/ofr_003',
    meta: { product: 'Plastic Granules PP Grade' },
  },
  {
    id: 'bn_006', userId: 'user_buyer_001', role: 'buyer',
    type: 'INVENTORY_LIVE', category: 'Inventory',
    title: 'Surplus Inventory Listings Updated',
    description: 'New surplus inventory listings available in Industrial Machinery. Review listings and send RFQs.',
    timestamp: new Date(Date.now() - 4   * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: null, relatedId: null,
    actionLabel: 'Browse Inventory', actionPath: '/marketplace',
    meta: { resultCount: 8, category: 'Industrial Machinery' },
  },
  {
    id: 'bn_007', userId: 'user_buyer_001', role: 'buyer',
    type: 'WELCOME', category: 'System',
    title: 'Welcome to Dead2Deal',
    description: 'Your buyer account is active. Start browsing excess inventory or submit a demand requirement.',
    timestamp: new Date(Date.now() - 30  * 24 * 60 * 60 * 1000).toISOString(),
    read: true, relatedType: null, relatedId: null,
    actionLabel: 'Browse Marketplace', actionPath: '/marketplace',
    meta: {},
  },
];

export const ADMIN_SEED = [
  {
    id: 'notif_adm_001',
    userId: 'user_admin',
    role: 'admin',
    category: 'System',
    title: 'New Dispute Escalated #DSP-2024-089',
    description: 'Buyer Priya Sharma (BuildRight Infra) filed a dispute against KSB India for ₹18,75,000 citing flange damage.',
    timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    read: false,
    relatedType: 'dispute',
    relatedId: 'DSP-2024-089',
    actionLabel: 'Review Dispute',
    actionPath: '/admin/disputes',
    meta: { priority: 'High', amount: 1875000 },
  },
  {
    id: 'notif_adm_002',
    userId: 'user_admin',
    role: 'admin',
    category: 'Operational',
    title: 'New KYC Submission: Coromandel Petrochem',
    description: 'Coromandel Petrochem Agencies submitted GSTIN & Certificate of Incorporation documents for platform verification.',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    read: false,
    relatedType: 'kyc',
    relatedId: 'KYC-2024-001',
    actionLabel: 'Review Verification',
    actionPath: '/admin/kyc',
    meta: { gstin: '33AAHCC8812K1Z9' },
  },
  {
    id: 'notif_adm_003',
    userId: 'user_admin',
    role: 'admin',
    category: 'Commercial',
    title: 'High-Value RFQ Initiated: ₹24,50,000',
    description: 'A large RFQ for 15 Industrial Submersible Pumps was initiated exceeding the ₹5,00,000 platform alert threshold.',
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    read: true,
    relatedType: 'rfq',
    relatedId: 'd2d_rfq_001',
    actionLabel: 'Inspect RFQ',
    actionPath: '/admin/rfqs',
    meta: { value: 2450000 },
  },
  {
    id: 'notif_adm_004',
    userId: 'user_admin',
    role: 'admin',
    category: 'Operational',
    title: 'Escrow Status Changed: D2D-ORD-2024-8841',
    description: 'Buyer confirmed receipt of delivery tracking TCI-881203IN. Escrow inspection lock countdown initiated.',
    timestamp: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    read: true,
    relatedType: 'order',
    relatedId: 'D2D-ORD-2024-8841',
    actionLabel: 'View Transaction',
    actionPath: '/admin/orders',
    meta: { status: 'Escrow Secured' },
  },
  {
    id: 'notif_adm_005',
    userId: 'user_admin',
    role: 'admin',
    category: 'System',
    title: 'Large Inventory Listing Added: ₹68.5L',
    description: 'Deccan Electro-Fab Corp listed 40 units of HT Switchgear panels. Auto-assigned to Slow-Moving surplus watch.',
    timestamp: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    read: true,
    relatedType: 'inventory',
    relatedId: 'inv_003',
    actionLabel: 'Check Catalog',
    actionPath: '/admin/inventory',
    meta: {},
  },
  {
    id: 'notif_adm_006',
    userId: 'user_admin',
    role: 'admin',
    category: 'System',
    title: 'Daily Platform Health Check: Operational',
    description: 'All escrow nodes, KYC OCR pipelines, and real-time counter-offer sockets running within 45ms latency.',
    timestamp: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    read: true,
    relatedType: null,
    relatedId: null,
    actionLabel: 'View Telemetry',
    actionPath: '/admin/analytics',
    meta: {},
  },
];

const LS_KEY = 'dead2deal_notifications';

// ── Storage helpers ────────────────────────────────────────────────
function getSeededData(userId, role) {
  if (role === 'admin')  return ADMIN_SEED.map(n => ({ ...n }));
  if (role === 'seller') return SELLER_SEED.map(n => ({ ...n }));
  if (role === 'buyer')  return BUYER_SEED.map(n => ({ ...n }));
  return [];
}

export function loadNotifications(userId, role) {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const all = JSON.parse(raw);
      const mine = all.filter(n => n.userId === userId);
      // If this user has no saved data yet, seed and save
      if (mine.length === 0) {
        const seeded = getSeededData(userId, role);
        const rest   = all.filter(n => n.userId !== userId);
        localStorage.setItem(LS_KEY, JSON.stringify([...rest, ...seeded]));
        return seeded;
      }
      return mine;
    }
    // First ever load — seed both users so switching works
    const seller = getSeededData('user_seller_001', 'seller');
    const buyer  = getSeededData('user_buyer_001',  'buyer');
    localStorage.setItem(LS_KEY, JSON.stringify([...seller, ...buyer]));
    return role === 'seller' ? seller : buyer;
  } catch {
    return getSeededData(userId, role);
  }
}

export function saveNotifications(userId, updated) {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    const rest = all.filter(n => n.userId !== userId);
    localStorage.setItem(LS_KEY, JSON.stringify([...rest, ...updated]));
  } catch { /* silently fail */ }
}

export function markNotificationRead(userId, role, notifId) {
  const list = loadNotifications(userId, role);
  const updated = list.map(n => n.id === notifId ? { ...n, read: true } : n);
  saveNotifications(userId, updated);
  return updated;
}

export function markNotificationUnread(userId, role, notifId) {
  const list = loadNotifications(userId, role);
  const updated = list.map(n => n.id === notifId ? { ...n, read: false } : n);
  saveNotifications(userId, updated);
  return updated;
}

export function markAllNotificationsRead(userId, role) {
  const list = loadNotifications(userId, role);
  const updated = list.map(n => ({ ...n, read: true }));
  saveNotifications(userId, updated);
  return updated;
}

export function getUnreadCount(userId, role) {
  const list = loadNotifications(userId, role);
  return list.filter(n => !n.read).length;
}

export function addNotification(notif) {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    const newNotif = { ...notif, id: `notif_${Date.now()}`, timestamp: new Date().toISOString(), read: false };
    localStorage.setItem(LS_KEY, JSON.stringify([newNotif, ...all]));
    return newNotif;
  } catch {
    return null;
  }
}

// ── Relative time helper ───────────────────────────────────────────
export function relativeTime(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)    return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60)    return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.floor(m / 60);
  if (h < 24)    return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  if (d < 7)     return `${d} day${d === 1 ? '' : 's'} ago`;
  const w = Math.floor(d / 7);
  if (w < 5)     return `${w} week${w === 1 ? '' : 's'} ago`;
  const mo = Math.floor(d / 30);
  return `${mo} month${mo === 1 ? '' : 's'} ago`;
}

// ── getUserId helper (maps auth user to notification userId) ───────
export function getNotifUserId(user) {
  if (!user) return null;
  if (user.role === 'seller') return 'user_seller_001';
  if (user.role === 'buyer')  return 'user_buyer_001';
  return user.id || 'user_guest';
}
