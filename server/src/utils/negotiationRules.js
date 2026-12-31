/**
 * Which offer and RFQ states a party may move from, in one place.
 *
 * A deal has two people in it, and both endpoints used to accept any move from any state: a
 * buyer could accept the offer they wrote themselves, and an accepted offer that already became
 * an order could still be rejected, leaving an order with no negotiation behind it. These rules
 * are the single answer both the controller and the repository consult.
 */
export const OFFER_STATUSES = ['SUBMITTED', 'COUNTER_OFFER', 'ACCEPTED', 'REJECTED', 'EXPIRED'];

// A party can respond only while the other side's offer is standing.
export const RESPONDABLE_OFFER_STATUSES = ['SUBMITTED', 'COUNTER_OFFER'];
export const TERMINAL_OFFER_STATUSES = ['ACCEPTED', 'REJECTED', 'EXPIRED'];

export const RFQ_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'NEGOTIATING', 'ACCEPTED', 'REJECTED', 'EXPIRED'];

// The buyer owns the request, so the buyer moves it between these states. ACCEPTED and REJECTED
// are reached by accepting or rejecting an offer, not by setting the status directly: that is
// what left an RFQ accepted with no order behind it.
const BUYER_RFQ_TRANSITIONS = {
  SUBMITTED: ['UNDER_REVIEW', 'NEGOTIATING', 'EXPIRED'],
  UNDER_REVIEW: ['NEGOTIATING', 'EXPIRED'],
  NEGOTIATING: ['EXPIRED'],
  ACCEPTED: [],
  REJECTED: [],
  EXPIRED: [],
};

const SELLER_RFQ_TRANSITIONS = {
  SUBMITTED: ['UNDER_REVIEW', 'NEGOTIATING', 'EXPIRED'],
  UNDER_REVIEW: ['NEGOTIATING', 'EXPIRED'],
  NEGOTIATING: ['EXPIRED'],
  ACCEPTED: [],
  REJECTED: [],
  EXPIRED: [],
};

export function canRespondToOffer(offer, userId) {
  if (!offer) return false;
  // Your own offer is not yours to accept, reject or counter: the other party answers it.
  return offer.senderId !== userId;
}

export function offerStatusAllowsResponse(status) {
  return RESPONDABLE_OFFER_STATUSES.includes(status);
}

export function rfqTransitionsFor(role) {
  return role === 'SELLER' ? SELLER_RFQ_TRANSITIONS : BUYER_RFQ_TRANSITIONS;
}

export function canTransitionRFQ(role, from, to) {
  const allowed = rfqTransitionsFor(role)[from];
  return Array.isArray(allowed) && allowed.includes(to);
}
