// Dead2Deal — Offers & RFQs Data Layer (Phase 7)
// Manages: RFQs, Offers, Negotiation history, Transactions
// localStorage keys: dead2deal_offers
// Compatible with products.js, inventory.js, sellers.js, dashboard.js

// ── Constants ─────────────────────────────────────────────────────
export const OFFER_TYPE = { RFQ: 'RFQ', OFFER: 'Offer' };

export const OFFER_STATUS = {
  SUBMITTED:      'Submitted',
  UNDER_REVIEW:   'Under Review',
  PENDING:        'Pending',
  VIEWED:         'Viewed',
  SENT:           'Sent',
  OFFER_RECEIVED: 'Offer Received',
  NEGOTIATING:    'Negotiating',
  COUNTERED:      'Countered',
  ACCEPTED:       'Accepted',
  REJECTED:       'Rejected',
  EXPIRED:        'Expired',
};

// ── Mock buyer profiles ──────────────────────────────────────────
export const MOCK_BUYERS = {
  buyer_001: {
    id: 'buyer_001',
    company: 'BuildRight Infrastructure Pvt. Ltd.',
    contact: 'Priya Kapoor',
    email: 'priya@buildright.in',
    location: 'Delhi NCR',
    category: 'Construction & Infrastructure',
    verified: true,
    memberSince: 'Jan 2023',
    previousDeals: 4,
    initials: 'BR',
    avatarColor: '#0284c7',
  },
  buyer_002: {
    id: 'buyer_002',
    company: 'Alpha Industrial Distributors',
    contact: 'Suresh Menon',
    email: 'suresh@alphadist.com',
    location: 'Hyderabad, TG',
    category: 'Industrial Distribution',
    verified: true,
    memberSince: 'Aug 2022',
    previousDeals: 8,
    initials: 'AD',
    avatarColor: '#7c3aed',
  },
  buyer_003: {
    id: 'buyer_003',
    company: 'NextGen Plastics Pvt. Ltd.',
    contact: 'Rahul Shah',
    email: 'rahul@nextgenplastics.com',
    location: 'Ahmedabad, GJ',
    category: 'Manufacturing — Polymers',
    verified: true,
    memberSince: 'Mar 2024',
    previousDeals: 2,
    initials: 'NP',
    avatarColor: '#d97706',
  },
  buyer_004: {
    id: 'buyer_004',
    company: 'Sharma & Sons Trading Co.',
    contact: 'Ankit Sharma',
    email: 'ankit@sharmatrading.com',
    location: 'Delhi, DL',
    category: 'General Trading',
    verified: false,
    memberSince: 'Jun 2024',
    previousDeals: 1,
    initials: 'SS',
    avatarColor: '#dc2626',
  },
};

// ── Seed offers data ─────────────────────────────────────────────
// These mirror dashboard.js offersAndRFQs + negotiation history
export const SEED_OFFERS = [
  {
    id: 'rfq_001',
    type: OFFER_TYPE.RFQ,
    productId: 'prod_001',
    productTitle: 'Industrial Hydraulic Pumps',
    productCondition: 'New / Unused',
    productImage: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80',
    listedPrice: 125000,
    availableQty: 50,
    sellerId: 'seller_001',
    sellerName: 'KSB India Pvt. Ltd.',
    buyerId: 'buyer_001',
    quantity: 20,
    targetPrice: 115000,
    offerPrice: null,
    message: 'We need 20 units for a large construction project. Can you offer a better price for immediate purchase?',
    deliveryLocation: 'Delhi NCR',
    requiredBy: '2024-10-15',
    submittedAt: '2024-09-10T10:32:00Z',
    validFor: 7,
    status: OFFER_STATUS.NEGOTIATING,
    expiresAt: '2024-09-17T10:32:00Z',
    history: [
      {
        id: 'h1', actor: 'buyer', action: 'RFQ Submitted',
        quantity: 20, price: 115000, message: 'We need 20 units for a large construction project.',
        timestamp: '2024-09-10T10:32:00Z',
      },
      {
        id: 'h2', actor: 'seller', action: 'Seller Responded',
        quantity: 20, price: 121000, message: 'Happy to supply at ₹1,21,000/unit for 20 units. This is our best bulk price.',
        timestamp: '2024-09-10T11:05:00Z',
      },
      {
        id: 'h3', actor: 'buyer', action: 'Buyer Counter Offer',
        quantity: 20, price: 118000, message: 'We can do ₹1,18,000/unit. Please confirm.',
        timestamp: '2024-09-10T11:22:00Z',
      },
    ],
  },
  {
    id: 'rfq_002',
    type: OFFER_TYPE.OFFER,
    productId: 'prod_002',
    productTitle: 'CNC Machining Centre (Used)',
    productCondition: 'Used',
    productImage: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80',
    listedPrice: 2400000,
    availableQty: 5,
    sellerId: 'seller_001',
    sellerName: 'KSB India Pvt. Ltd.',
    buyerId: 'buyer_002',
    quantity: 2,
    targetPrice: null,
    offerPrice: 2100000,
    message: 'Interested in 2 units. Can proceed quickly with payment.',
    deliveryLocation: 'Hyderabad, TG',
    requiredBy: null,
    submittedAt: '2024-09-09T14:20:00Z',
    validFor: 7,
    status: OFFER_STATUS.PENDING,
    expiresAt: '2024-09-16T14:20:00Z',
    history: [
      {
        id: 'h1', actor: 'buyer', action: 'Offer Submitted',
        quantity: 2, price: 2100000, message: 'Interested in 2 units. Can proceed quickly with payment.',
        timestamp: '2024-09-09T14:20:00Z',
      },
    ],
  },
  {
    id: 'rfq_003',
    type: OFFER_TYPE.RFQ,
    productId: 'prod_008',
    productTitle: 'LED Panel Lights (300 units)',
    productCondition: 'Open Box',
    productImage: 'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&q=80',
    listedPrice: 900,
    availableQty: 300,
    sellerId: 'seller_001',
    sellerName: 'KSB India Pvt. Ltd.',
    buyerId: 'buyer_003',
    quantity: 200,
    targetPrice: 750,
    offerPrice: null,
    message: 'Need 200 units for a commercial project. Please share best price.',
    deliveryLocation: 'Ahmedabad, GJ',
    requiredBy: '2024-09-30',
    submittedAt: '2024-09-12T09:15:00Z',
    validFor: 6,
    status: OFFER_STATUS.PENDING,
    expiresAt: '2024-09-18T09:15:00Z',
    history: [
      {
        id: 'h1', actor: 'buyer', action: 'RFQ Submitted',
        quantity: 200, price: 750, message: 'Need 200 units for a commercial project. Please share best price.',
        timestamp: '2024-09-12T09:15:00Z',
      },
    ],
  },
  {
    id: 'rfq_004',
    type: OFFER_TYPE.OFFER,
    productId: 'prod_004',
    productTitle: 'Office Workstations (100 units)',
    productCondition: 'Used',
    productImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80',
    listedPrice: 5600,
    availableQty: 100,
    sellerId: 'seller_001',
    sellerName: 'KSB India Pvt. Ltd.',
    buyerId: 'buyer_004',
    quantity: 30,
    targetPrice: null,
    offerPrice: 4200,
    message: 'Looking for 30 units for office relocation project.',
    deliveryLocation: 'Delhi, DL',
    requiredBy: null,
    submittedAt: '2024-09-08T11:00:00Z',
    validFor: 14,
    status: OFFER_STATUS.ACCEPTED,
    expiresAt: '2024-09-22T11:00:00Z',
    agreedPrice: 4200,
    history: [
      {
        id: 'h1', actor: 'buyer', action: 'Offer Submitted',
        quantity: 30, price: 4200, message: 'Looking for 30 units for office relocation project.',
        timestamp: '2024-09-08T11:00:00Z',
      },
      {
        id: 'h2', actor: 'seller', action: 'Offer Accepted',
        quantity: 30, price: 4200, message: 'Accepted. We will arrange delivery within 5 business days.',
        timestamp: '2024-09-08T14:30:00Z',
      },
    ],
  },
  {
    id: 'rfq_005',
    type: OFFER_TYPE.RFQ,
    productId: 'prod_001',
    productTitle: 'Industrial Hydraulic Pumps',
    productCondition: 'New / Unused',
    productImage: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80',
    listedPrice: 125000,
    availableQty: 50,
    sellerId: 'seller_001',
    sellerName: 'KSB India Pvt. Ltd.',
    buyerId: 'buyer_002',
    quantity: 200,
    targetPrice: 320,
    offerPrice: null,
    message: 'Interested in bulk purchase of plastic granules.',
    deliveryLocation: 'Ahmedabad, GJ',
    requiredBy: '2024-09-30',
    submittedAt: '2024-09-12T08:00:00Z',
    validFor: 6,
    status: OFFER_STATUS.PENDING,
    expiresAt: '2024-09-18T08:00:00Z',
    history: [
      {
        id: 'h1', actor: 'buyer', action: 'RFQ Submitted',
        quantity: 200, price: 320, message: 'Interested in bulk purchase.',
        timestamp: '2024-09-12T08:00:00Z',
      },
    ],
  },
  {
    id: 'rfq_006',
    type: OFFER_TYPE.OFFER,
    productId: 'prod_001',
    productTitle: 'Industrial Hydraulic Pumps',
    productCondition: 'New / Unused',
    productImage: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80',
    listedPrice: 125000,
    availableQty: 50,
    sellerId: 'seller_001',
    sellerName: 'KSB India Pvt. Ltd.',
    buyerId: 'buyer_002',
    quantity: 10,
    targetPrice: null,
    offerPrice: 98000,
    message: 'Offer for small lot. Quick decision.',
    deliveryLocation: 'Hyderabad, TG',
    requiredBy: null,
    submittedAt: '2024-09-01T10:00:00Z',
    validFor: 7,
    status: OFFER_STATUS.EXPIRED,
    expiresAt: '2024-09-08T10:00:00Z',
    history: [
      {
        id: 'h1', actor: 'buyer', action: 'Offer Submitted',
        quantity: 10, price: 98000, message: 'Offer for small lot. Quick decision.',
        timestamp: '2024-09-01T10:00:00Z',
      },
      {
        id: 'h2', actor: 'system', action: 'Offer Expired',
        quantity: 10, price: 98000, message: 'Offer validity period ended.',
        timestamp: '2024-09-08T10:00:00Z',
      },
    ],
  },
];

// ── localStorage helpers ─────────────────────────────────────────
const STORAGE_KEY = 'dead2deal_offers';

export function loadOffers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* fall through */ }
  saveOffers(SEED_OFFERS);
  return SEED_OFFERS;
}

export function saveOffers(offers) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(offers)); } catch { }
}

export function getOfferById(id) {
  return loadOffers().find(o => o.id === id) || null;
}

export function addOffer(offer) {
  const current = loadOffers();
  const updated = [offer, ...current];
  saveOffers(updated);
  return updated;
}

export function updateOffer(id, changes) {
  const current = loadOffers();
  const updated = current.map(o => o.id === id ? { ...o, ...changes } : o);
  saveOffers(updated);
  return updated;
}

// ── Offer/RFQ creation from modal ───────────────────────────────
export function createOfferFromModal({ type, product, formData, buyerInfo }) {
  const id = `d2d_${type === 'RFQ' ? 'rfq' : 'ofr'}_${Date.now()}`;
  const now = new Date().toISOString();
  const validDays = Number(formData.validFor || 7);
  const expires = new Date(Date.now() + validDays * 86400000).toISOString();

  const firstEvent = {
    id: 'h1',
    actor: 'buyer',
    action: type === 'RFQ' ? 'RFQ Submitted' : 'Offer Submitted',
    quantity: Number(formData.quantity),
    price: type === 'RFQ' ? (Number(formData.targetPrice) || null) : Number(formData.offerPrice),
    message: formData.message || '',
    timestamp: now,
  };

  return {
    id,
    type,
    productId: product.id,
    productTitle: product.title,
    productCondition: product.condition,
    productImage: product.images?.[0] || '',
    listedPrice: product.pricePerUnit,
    availableQty: product.quantity,
    sellerId: product.sellerId || 'seller_001',
    sellerName: buyerInfo?.sellerName || 'Seller',
    buyerId: buyerInfo?.buyerId || 'buyer_guest',
    buyerCompany: formData.companyName || buyerInfo?.company || 'Unknown Company',
    buyerEmail: formData.email || '',
    buyerPhone: formData.phone || '',
    buyerContact: formData.contactPerson || '',
    quantity: Number(formData.quantity),
    targetPrice: type === 'RFQ' ? (Number(formData.targetPrice) || null) : null,
    offerPrice: type === 'Offer' ? Number(formData.offerPrice) : null,
    message: formData.message || '',
    deliveryLocation: formData.deliveryLocation || '',
    requiredBy: formData.requiredBy || null,
    submittedAt: now,
    validFor: validDays,
    status: OFFER_STATUS.PENDING,
    expiresAt: expires,
    agreedPrice: null,
    history: [firstEvent],
  };
}

// ── Respond to an offer (counter / accept / reject) ─────────────
export function respondToOffer(id, { action, price, quantity, message, actorRole }) {
  const offer = getOfferById(id);
  if (!offer) return null;

  const now = new Date().toISOString();
  let newStatus = offer.status;
  let agreedPrice = offer.agreedPrice;

  if (action === 'accept') {
    newStatus = OFFER_STATUS.ACCEPTED;
    agreedPrice = price || offer.offerPrice || offer.targetPrice;
  } else if (action === 'reject') {
    newStatus = OFFER_STATUS.REJECTED;
  } else if (action === 'counter') {
    newStatus = OFFER_STATUS.NEGOTIATING;
  }

  const historyEvent = {
    id: `h${(offer.history || []).length + 1}`,
    actor: actorRole,
    action: action === 'accept' ? (actorRole === 'seller' ? 'Seller Accepted' : 'Buyer Accepted')
          : action === 'reject' ? (actorRole === 'seller' ? 'Seller Rejected' : 'Buyer Rejected')
          : (actorRole === 'seller' ? 'Seller Counter Offer' : 'Buyer Counter Offer'),
    quantity: quantity || offer.quantity,
    price: price || offer.offerPrice || offer.targetPrice,
    message: message || '',
    timestamp: now,
  };

  const changes = {
    status: newStatus,
    agreedPrice,
    history: [...(offer.history || []), historyEvent],
  };

  updateOffer(id, changes);
  return { ...offer, ...changes };
}

// ── Helpers ───────────────────────────────────────────────────────
export function formatTimestamp(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now - d;
  const diffH = diffMs / 3600000;
  const diffD = diffMs / 86400000;

  if (diffH < 1) return `${Math.floor(diffMs / 60000)} minutes ago`;
  if (diffH < 24) return `${Math.floor(diffH)} hours ago`;
  if (diffD < 2) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatTimeShort(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateShort(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function isExpired(offer) {
  if (!offer.expiresAt) return false;
  return new Date(offer.expiresAt) < new Date();
}

export function getDaysRemaining(expiresAt) {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt) - new Date();
  if (diff <= 0) return 0;
  return Math.ceil(diff / 86400000);
}

export function getEffectivePrice(offer) {
  return offer.offerPrice || offer.targetPrice;
}

export function getTotalValue(offer) {
  const price = getEffectivePrice(offer);
  if (!price || !offer.quantity) return null;
  return price * offer.quantity;
}

export function newOfferId(type) {
  return `d2d_${type === 'RFQ' ? 'rfq' : 'ofr'}_${Date.now()}`;
}

// ── Sort offers ──────────────────────────────────────────────────
export function sortOffers(offers, sortBy = 'newest') {
  const arr = [...offers];
  if (sortBy === 'newest') {
    return arr.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  }
  if (sortBy === 'oldest') {
    return arr.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
  }
  if (sortBy === 'value') {
    return arr.sort((a, b) => {
      const va = (a.offerPrice || a.targetPrice || 0) * (a.quantity || 1);
      const vb = (b.offerPrice || b.targetPrice || 0) * (b.quantity || 1);
      return vb - va;
    });
  }
  return arr;
}

// ── Seller sends an initial offer in response to an RFQ ──────────
// This sets the offerPrice and moves status to Negotiating
export function sellerSendOffer(rfqId, { offerPrice, quantity, deliveryTimeline, validFor, message }) {
  const offer = getOfferById(rfqId);
  if (!offer) return null;

  const now = new Date().toISOString();
  const validDays = Number(validFor || 7);
  const expires = new Date(Date.now() + validDays * 86400000).toISOString();

  const historyEvent = {
    id: `h${(offer.history || []).length + 1}`,
    actor: 'seller',
    action: 'Seller Sent Offer',
    quantity: Number(quantity) || offer.quantity,
    price: Number(offerPrice),
    message: message || '',
    deliveryTimeline: deliveryTimeline || '',
    timestamp: now,
  };

  const changes = {
    offerPrice:       Number(offerPrice),
    quantity:         Number(quantity) || offer.quantity,
    status:           OFFER_STATUS.NEGOTIATING,
    expiresAt:        expires,
    validFor:         validDays,
    history:          [...(offer.history || []), historyEvent],
    updatedAt:        now,
    sellerMessage:    message || '',
    deliveryTimeline: deliveryTimeline || '',
  };

  updateOffer(rfqId, changes);
  return { ...offer, ...changes };
}

// ── Get all offers/RFQs visible to a seller (sellerId match) ─────
export function getOffersForSeller(sellerId) {
  return loadOffers().filter(o => o.sellerId === sellerId);
}

// ── Get all offers/RFQs visible to a buyer (buyerId match) ──────
export function getOffersForBuyer(buyerId) {
  return loadOffers().filter(o => o.buyerId === buyerId);
}
