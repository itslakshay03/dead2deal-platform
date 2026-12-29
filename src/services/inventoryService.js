import { apiClient } from './apiClient.js';

export async function getInventory(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);
  if (params.category) query.set('category', params.category);
  if (params.status) query.set('status', params.status);
  if (params.search) query.set('search', params.search);

  const qs = query.toString();
  const res = await apiClient.get(`/inventory${qs ? `?${qs}` : ''}`);
  return res;
}

export async function getInventoryItem(id) {
  const res = await apiClient.get(`/inventory/${id}`);
  return res.item;
}

/**
 * Create a listing. A failure is thrown, never swallowed: a seller must not be told their
 * listing was saved when the API refused it.
 */
export async function createInventoryItem(data) {
  const res = await apiClient.post('/inventory', data);
  return res.item;
}

export async function updateInventoryItem(id, data) {
  const res = await apiClient.put(`/inventory/${id}`, data);
  return res.item;
}

export async function updateInventoryStatus(id, status) {
  const res = await apiClient.patch(`/inventory/${id}/status`, { status });
  return res.item;
}

export async function deleteInventoryItem(id) {
  const res = await apiClient.delete(`/inventory/${id}`);
  return res;
}

export default {
  getInventory,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  updateInventoryStatus,
  deleteInventoryItem,
};
