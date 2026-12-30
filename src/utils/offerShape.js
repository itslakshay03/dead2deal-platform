import { OFFER_STATUS } from '../data/offers';

/**
 * The API and the screens speak different languages.
 *
 * Offers and RFQs arrive with their relations attached (sender, RFQ, inventory item, both
 * parties). These mappers turn either one into the row shape the Offers screens render, so
 * the two screens cannot drift apart and nothing on a screen is invented client-side.
 */
export const OFFER_STATUS_MAP = {
  SUBMITTED: OFFER_STATUS.PENDING,
  COUNTER_OFFER: OFFER_STATUS.COUNTERED,
  ACCEPTED: OFFER_STATUS.ACCEPTED,
  REJECTED: OFFER_STATUS.REJECTED,
  EXPIRED: OFFER_STATUS.EXPIRED,
};

export const RFQ_STATUS_MAP = {
  SUBMITTED: OFFER_STATUS.SUBMITTED,
  UNDER_REVIEW: OFFER_STATUS.UNDER_REVIEW,
  NEGOTIATING: OFFER_STATUS.NEGOTIATING,
  ACCEPTED: OFFER_STATUS.ACCEPTED,
  REJECTED: OFFER_STATUS.REJECTED,
  EXPIRED: OFFER_STATUS.EXPIRED,
};

const num = (value) => (value === null || value === undefined ? null : Number(value));

const companyOf = (user) => user?.company?.companyName || user?.name || null;

const locationOf = (user) =>
  [user?.company?.city, user?.company?.state].filter(Boolean).join(', ') || null;

const initialsOf = (text) =>
  String(text || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

const profileOf = (user) => {
  if (!user) return null;
  const company = companyOf(user);
  return {
    id: user.id,
    company: company || 'Not provided',
    verified: Boolean(user.company?.isVerified),
    location: locationOf(user),
    initials: initialsOf(company),
    email: user.email || null,
    memberSince: user.createdAt
      ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
      : null,
  };
};

export const normalizeOffer = (offer) => {
  if (!offer) return null;
  const item = offer.rfq?.inventoryItem || {};
  const sender = offer.sender || {};
  return {
    id: offer.id,
    type: 'Offer',
    rfqId: offer.rfqId,
    buyerId: sender.id,
    buyer: profileOf(sender),
    buyerCompany: companyOf(sender),
    buyerVerified: Boolean(sender.company?.isVerified),
    buyerLocation: locationOf(sender),
    sellerName: companyOf(offer.rfq?.seller),
    seller: profileOf(offer.rfq?.seller),
    productTitle: item.title || item.productName || 'Inventory item',
    productCondition: item.category || '',
    productImage: Array.isArray(item.images) ? item.images[0] : null,
    quantity: offer.quantity,
    offerPrice: num(offer.amount),
    targetPrice: num(offer.rfq?.requestedPrice),
    message: offer.message || offer.rfq?.message || '',
    submittedAt: offer.createdAt,
    updatedAt: offer.updatedAt,
    status: OFFER_STATUS_MAP[offer.status] || offer.status,
    expiresAt: null,
    history: Array.isArray(offer.history) ? offer.history : [],
    apiStatus: offer.status,
  };
};

export const normalizeRFQ = (rfq) => {
  if (!rfq) return null;
  const item = rfq.inventoryItem || {};
  const buyer = rfq.buyer || {};
  return {
    id: rfq.id,
    type: 'RFQ',
    rfqId: rfq.id,
    buyerId: buyer.id,
    buyer: profileOf(buyer),
    buyerCompany: companyOf(buyer),
    buyerVerified: Boolean(buyer.company?.isVerified),
    buyerLocation: locationOf(buyer),
    sellerName: companyOf(rfq.seller),
    seller: profileOf(rfq.seller),
    productTitle: item.title || item.productName || 'Inventory item',
    productCondition: item.category || '',
    productImage: Array.isArray(item.images) ? item.images[0] : null,
    quantity: rfq.quantity,
    offerPrice: null,
    targetPrice: num(rfq.requestedPrice),
    message: rfq.message || rfq.notes || '',
    submittedAt: rfq.createdAt,
    updatedAt: rfq.updatedAt,
    status: RFQ_STATUS_MAP[rfq.status] || rfq.status,
    expiresAt: null,
    history: [],
    apiStatus: rfq.status,
  };
};
