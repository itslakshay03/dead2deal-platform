import { apiClient } from './apiClient.js';

export async function getOrders(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);
  if (params.status) query.set('status', params.status);

  const qs = query.toString();
  const endpoint = `/orders${qs ? `?${qs}` : ''}`;
  const res = await apiClient.get(endpoint);
  return res;
}

export async function getOrderById(id) {
  const res = await apiClient.get(`/orders/${id}`);
  return res.order;
}

export async function createOrder(data) {
  const res = await apiClient.post('/orders', data);
  return res.order;
}

export async function updateOrderStatus(id, data) {
  const res = await apiClient.patch(`/orders/${id}/status`, data);
  return res.order;
}

export default {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
};

/** The buyer calling the order off before dispatch. Stock returns to the listing. */
export async function cancelOrder(id, reason) {
  const res = await apiClient.post(`/orders/${id}/cancel`, { reason });
  return res.order;
}
