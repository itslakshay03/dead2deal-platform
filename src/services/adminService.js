import apiClient from './apiClient.js';

function toQueryString(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value);
    }
  }
  const str = query.toString();
  return str ? `?${str}` : '';
}

export const adminService = {
  // ── Dashboard ──
  async getDashboard() {
    return await apiClient.get('/admin/dashboard');
  },

  // ── Users ──
  async getUsers(params = {}) {
    return await apiClient.get(`/admin/users${toQueryString(params)}`);
  },

  async getUser(id) {
    return await apiClient.get(`/admin/users/${id}`);
  },

  async deleteUser(id) {
    return await apiClient.delete(`/admin/users/${id}`);
  },

  async updateUserStatus(id, status) {
    return await apiClient.patch(`/admin/users/${id}/status`, { status });
  },

  // ── Buyers ──
  async getBuyers(params = {}) {
    return await apiClient.get(`/admin/buyers${toQueryString(params)}`);
  },

  // ── Sellers ──
  async getSellers(params = {}) {
    return await apiClient.get(`/admin/sellers${toQueryString(params)}`);
  },

  async getSeller(id) {
    return await apiClient.get(`/admin/sellers/${id}`);
  },

  async updateSellerStatus(id, status) {
    return await apiClient.patch(`/admin/sellers/${id}/status`, { status });
  },

  // ── Inventory Moderation ──
  async getInventory(params = {}) {
    return await apiClient.get(`/admin/inventory${toQueryString(params)}`);
  },

  async getInventoryItem(id) {
    return await apiClient.get(`/admin/inventory/${id}`);
  },

  async updateInventoryStatus(id, status) {
    return await apiClient.patch(`/admin/inventory/${id}/status`, { status });
  },

  // ── RFQs ──
  async getRFQs(params = {}) {
    return await apiClient.get(`/admin/rfqs${toQueryString(params)}`);
  },

  async getRFQ(id) {
    return await apiClient.get(`/admin/rfqs/${id}`);
  },

  // ── Offers ──
  async getOffers(params = {}) {
    return await apiClient.get(`/admin/offers${toQueryString(params)}`);
  },

  async getOffer(id) {
    return await apiClient.get(`/admin/offers/${id}`);
  },

  // ── Orders ──
  async getOrders(params = {}) {
    return await apiClient.get(`/admin/orders${toQueryString(params)}`);
  },

  async getOrder(id) {
    return await apiClient.get(`/admin/orders/${id}`);
  },

  async updateOrderStatus(id, updateData) {
    return await apiClient.patch(`/admin/orders/${id}/status`, updateData);
  },

  // ── Notifications ──
  async getNotifications(params = {}) {
    return await apiClient.get(`/admin/notifications${toQueryString(params)}`);
  },

  // ── Audit Logs ──
  async getAuditLogs(params = {}) {
    return await apiClient.get(`/admin/audit-logs${toQueryString(params)}`);
  },
};

export default adminService;

// ── Analytics and settings ──
export async function getAnalytics() {
  return await apiClient.get('/admin/analytics');
}

export async function getPlatformSettings() {
  return await apiClient.get('/admin/settings');
}

/** Save the client's per-category GST rate on goods. Empty inputs are left unset, not zeroed. */
export async function saveGoodsGstRates(rates, confirmZeroAll = false) {
  return await apiClient.put('/admin/settings/goods-gst-rates', { rates, confirmZeroAll });
}
