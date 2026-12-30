import apiClient from './apiClient.js';

export async function listDisputes(params = {}) {
  const q = new URLSearchParams();
  if (params.status) q.set('status', params.status);
  if (params.orderId) q.set('orderId', params.orderId);
  const qs = q.toString();
  const res = await apiClient.get(`/disputes${qs ? `?${qs}` : ''}`);
  return res.disputes || [];
}

export async function raiseDispute({ orderId, reason, description }) {
  const res = await apiClient.post('/disputes', { orderId, reason, description });
  return res.dispute;
}

export async function reviewDispute(id) {
  const res = await apiClient.patch(`/disputes/${id}/review`, {});
  return res.dispute;
}

export async function resolveDispute(id, { outcome, resolution }) {
  const res = await apiClient.patch(`/disputes/${id}/resolve`, { outcome, resolution });
  return res.dispute;
}

export default { listDisputes, raiseDispute, reviewDispute, resolveDispute };
