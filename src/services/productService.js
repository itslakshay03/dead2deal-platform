import { apiClient } from './apiClient.js';
import { products as fallbackProducts } from '../data/products.js';

export async function getProducts(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.category && params.category !== 'All') query.set('category', params.category);
    if (params.condition) query.set('condition', params.condition);
    if (params.location && params.location !== 'All India') query.set('location', params.location);
    if (params.search) query.set('search', params.search);

    const qs = query.toString();
    const endpoint = `/products${qs ? `?${qs}` : ''}`;
    const res = await apiClient.get(endpoint);
    return res;
  } catch (err) {
    console.warn('Backend product fetch fallback:', err.message);
    // Graceful fallback to static data if backend is unreachable
    let filtered = [...fallbackProducts];
    if (params.category && params.category !== 'All') {
      filtered = filtered.filter((p) => p.category === params.category);
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter((p) =>
        p.title.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
      );
    }
    return {
      success: true,
      products: filtered,
      items: filtered,
      total: filtered.length,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
  }
}

export async function getProductById(id) {
  try {
    const res = await apiClient.get(`/products/${id}`);
    return res.product;
  } catch (err) {
    console.warn('Backend product detail fallback:', err.message);
    const found = fallbackProducts.find((p) => p.id === id);
    if (!found) throw err;
    return found;
  }
}

export default {
  getProducts,
  getProductById,
};
