import { apiClient, apiConfig } from './apiClient.js';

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

/**
 * The buyer's GSTIN on one order. Optional, and only while the order has not been dispatched.
 */
export async function setOrderBuyerGstin(id, buyerGstin) {
  const res = await apiClient.patch(`/orders/${id}/buyer-gstin`, { buyerGstin });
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

/**
 * Downloads the order's invoice PDF.
 *
 * The file comes from the API with the session's token, so it is fetched rather than linked: a
 * plain link would arrive without the Authorization header and be refused.
 */
export async function downloadInvoice(id, invoiceNumber = null) {
  const token = localStorage.getItem('dead2deal_access_token');
  const response = await fetch(`${apiConfig.baseUrl}/orders/${id}/invoice`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let message = 'The invoice could not be downloaded.';
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      /* not JSON */
    }
    throw new Error(message);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // The file is named after the invoice number the buyer quotes to their accounts team, not a
  // slice of a database id. Slashes are not allowed in a filename.
  link.download = `invoice-${String(invoiceNumber || String(id).slice(0, 8)).replace(/[^A-Za-z0-9-]+/g, '-')}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking straight after the click cancelled the download in some browsers, so the button
  // looked dead. Give the save a moment to start.
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
