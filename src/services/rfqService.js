import { apiClient } from './apiClient.js';

export async function createRFQ(data) {
  const res = await apiClient.post('/rfqs', data);
  return res.rfq;
}

export async function getRFQs(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);
  if (params.status) query.set('status', params.status);

  const qs = query.toString();
  const endpoint = `/rfqs${qs ? `?${qs}` : ''}`;
  const res = await apiClient.get(endpoint);
  return res;
}

export async function getRFQById(id) {
  const res = await apiClient.get(`/rfqs/${id}`);
  return res.rfq;
}

export async function updateRFQStatus(id, status) {
  const res = await apiClient.patch(`/rfqs/${id}/status`, { status });
  return res.rfq;
}

export default {
  createRFQ,
  getRFQs,
  getRFQById,
  updateRFQStatus,
};
