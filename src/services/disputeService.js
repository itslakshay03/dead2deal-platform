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
  // The whole body, not only the dispute: the resolve also reports whether the money moved.
  const res = await apiClient.patch(`/disputes/${id}/resolve`, { outcome, resolution });
  return { dispute: res.dispute, refund: res.refund ?? null };
}

export default { listDisputes, raiseDispute, reviewDispute, resolveDispute };

export async function getDispute(id) {
  const res = await apiClient.get(`/disputes/${id}`);
  return res.dispute;
}

/** An admin's note on a dispute. Stored on the platform, so it survives a refresh. */
export async function addDisputeNote(id, body) {
  const res = await apiClient.post(`/disputes/${id}/notes`, { body });
  return res;
}
