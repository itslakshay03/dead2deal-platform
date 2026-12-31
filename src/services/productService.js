import { apiClient } from './apiClient.js';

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
    // A demo catalogue used to stand in for the API, so a failed fetch put listings on the
    // homepage that nobody was selling and whose links went nowhere. The pages now say the
    // listings cannot load, which is the truth.
    throw err;
  }
}

export async function getProductById(id) {
  try {
    const res = await apiClient.get(`/products/${id}`);
    return res.product;
  } catch (err) {
    // A missing product is a missing product; the demo catalogue used to answer for it.
    throw err;
  }
}

export default {
  getProducts,
  getProductById,
};
