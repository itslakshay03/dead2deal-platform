import { apiClient } from './apiClient.js';

export async function getOffers(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);
  if (params.rfqId) query.set('rfqId', params.rfqId);
  if (params.status) query.set('status', params.status);

  const qs = query.toString();
  const endpoint = `/offers${qs ? `?${qs}` : ''}`;
  const res = await apiClient.get(endpoint);
  return res;
}

export async function getOfferById(id) {
  const res = await apiClient.get(`/offers/${id}`);
  return res.offer;
}

export async function sendOffer(data) {
  const res = await apiClient.post('/offers', data);
  return res.offer;
}

export async function counterOffer(id, data) {
  const res = await apiClient.post(`/offers/${id}/counter`, data);
  return res.offer;
}

export async function acceptOffer(id, shippingAddress) {
  const res = await apiClient.post(`/offers/${id}/accept`, { shippingAddress });
  return res.offer;
}

export async function rejectOffer(id) {
  const res = await apiClient.post(`/offers/${id}/reject`);
  return res.offer;
}

export default {
  getOffers,
  getOfferById,
  sendOffer,
  counterOffer,
  acceptOffer,
  rejectOffer,
};
