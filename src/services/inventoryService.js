import { apiClient } from './apiClient.js';
import { loadInventory, saveInventory } from '../data/inventory.js';

export async function getInventory(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.category) query.set('category', params.category);
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);

    const qs = query.toString();
    const endpoint = `/inventory${qs ? `?${qs}` : ''}`;
    const res = await apiClient.get(endpoint);
    return res;
  } catch (err) {
    console.warn('Backend inventory fetch fallback:', err.message);
    const local = loadInventory();
    return {
      success: true,
      items: local,
      total: local.length,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
  }
}

export async function getInventoryItem(id) {
  try {
    const res = await apiClient.get(`/inventory/${id}`);
    return res.item;
  } catch (err) {
    console.warn('Backend inventory item fallback:', err.message);
    const local = loadInventory();
    const found = local.find((i) => i.id === id);
    if (!found) throw err;
    return found;
  }
}

export async function createInventoryItem(data) {
  try {
    const res = await apiClient.post('/inventory', data);
    return res.item;
  } catch (err) {
    console.warn('Backend create inventory fallback:', err.message);
    const local = loadInventory();
    const newItem = { id: `inv_${Date.now()}`, ...data, createdAt: new Date().toISOString() };
    saveInventory([newItem, ...local]);
    return newItem;
  }
}

export async function updateInventoryItem(id, data) {
  try {
    const res = await apiClient.put(`/inventory/${id}`, data);
    return res.item;
  } catch (err) {
    console.warn('Backend update inventory fallback:', err.message);
    const local = loadInventory();
    const updated = local.map((i) => (i.id === id ? { ...i, ...data } : i));
    saveInventory(updated);
    return data;
  }
}

export async function updateInventoryStatus(id, status) {
  try {
    const res = await apiClient.patch(`/inventory/${id}/status`, { status });
    return res.item;
  } catch (err) {
    console.warn('Backend status update fallback:', err.message);
    const local = loadInventory();
    const updated = local.map((i) => (i.id === id ? { ...i, status } : i));
    saveInventory(updated);
    return { id, status };
  }
}

export async function deleteInventoryItem(id) {
  try {
    await apiClient.delete(`/inventory/${id}`);
    return true;
  } catch (err) {
    console.warn('Backend delete inventory fallback:', err.message);
    const local = loadInventory();
    saveInventory(local.filter((i) => i.id !== id));
    return true;
  }
}

export default {
  getInventory,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  updateInventoryStatus,
  deleteInventoryItem,
};
