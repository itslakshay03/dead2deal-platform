import { OFFER_STATUS } from '../data/offers';
import { formatDate, formatTime, formatDateTime } from '../utils/datetime';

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


const CONDITION_LABELS = {
  NEW_UNUSED: 'New / Unused',
  OPEN_BOX: 'Open Box',
  USED: 'Used',
  REFURBISHED: 'Refurbished',
};

const num = (value) => (value === null || value === undefined ? null : Number(value));

const firstImage = (images) => {
  if (!Array.isArray(images) || images.length === 0) return null;
  const first = images[0];
  if (typeof first === 'string') return first;
  return first?.url || first?.secureUrl || first?.secure_url || null;
};

const companyOf = (user) => user?.company?.companyName || user?.name || null;

const locationOf = (user) =>
  [user?.company?.city, user?.company?.state].filter(Boolean).join(', ') || null;

// A seller whose company record has no city still has a city on their listings. The row used to
// read "Location not provided" for a seller whose listing on the same page said Ghaziabad.
const listingLocationOf = (item) =>
  [item?.locationCity, item?.locationState].filter(Boolean).join(', ') || null;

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
      ? formatDate(user.createdAt)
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
    // Either party can send an offer, so the buyer is always the RFQ's buyer and the
    // seller is the RFQ's seller - never whoever happened to send this message.
    buyerId: offer.rfq?.buyer?.id || sender.id,
    buyer: profileOf(offer.rfq?.buyer || sender),
    buyerCompany: companyOf(offer.rfq?.buyer) || companyOf(sender),
    buyerVerified: Boolean((offer.rfq?.buyer || sender).company?.isVerified),
    buyerLocation: locationOf(offer.rfq?.buyer) || locationOf(sender),
    sellerName: companyOf(offer.rfq?.seller),
    seller: profileOf(offer.rfq?.seller),
    sellerLocation: locationOf(offer.rfq?.seller) || listingLocationOf(item),
    senderId: sender.id,
    productTitle: item.title || item.productName || 'Inventory item',
    // The listing's condition, not its category: the page printed "Condition declared:
    // Pharmaceuticals" because the category was mapped into this field.
    productCondition: CONDITION_LABELS[item.condition] || item.condition || '',
    productCategory: item.category || '',
    productImage: firstImage(item.images),
    // The listing's own unit: the RFQ screens said "500 units" for a lot listed in Kg.
    unit: item.unit || 'Units',
    availableQty: num(item.quantity),
    listedPrice: num(item.unitPrice),
    quantity: offer.quantity,
    offerPrice: num(offer.amount),
    targetPrice: num(offer.rfq?.requestedPrice),
    message: offer.message || offer.rfq?.message || '',
    // Who wrote the words above. An offer can come from either party, so a fixed "Buyer message"
    // heading printed the seller's own quote note under the buyer's name.
    messageAuthor: offer.message
      ? (offer.rfq?.buyer?.id && sender.id === offer.rfq.buyer.id ? 'buyer' : 'seller')
      : (offer.rfq?.message ? 'buyer' : null),
    submittedAt: offer.createdAt,
    updatedAt: offer.updatedAt,
    status: OFFER_STATUS_MAP[offer.status] || offer.status,
    // The request this offer answers is in negotiation even while the offer itself reads
    // "Pending": the two screens were describing the same record with different words and the
    // NEGOTIATIONS count was 0 while a quote was open.
    rfqStatus: offer.rfq?.status || null,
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
    sellerLocation: locationOf(rfq.seller) || listingLocationOf(item),
    productTitle: item.title || item.productName || 'Inventory item',
    // The condition, not the category: the two were swapped here, which is why an RFQ printed
    // "Condition declared: Metals & Raw Materials".
    productCondition: CONDITION_LABELS[item.condition] || item.condition || '',
    productCategory: item.category || '',
    productImage: firstImage(item.images),
    unit: item.unit || 'Units',
    availableQty: num(item.quantity),
    listedPrice: num(item.unitPrice),
    quantity: rfq.quantity,
    offerPrice: null,
    targetPrice: num(rfq.requestedPrice),
    message: rfq.message || rfq.notes || '',
    messageAuthor: rfq.message || rfq.notes ? 'buyer' : null,
    submittedAt: rfq.createdAt,
    updatedAt: rfq.updatedAt,
    status: RFQ_STATUS_MAP[rfq.status] || rfq.status,
    expiresAt: null,
    history: [],
    apiStatus: rfq.status,
  };
};
