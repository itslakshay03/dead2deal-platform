import { apiClient } from './apiClient.js';

/**
 * Listing intelligence and buyer matches for one listing, computed by the API from real
 * enquiry and order history. Each match carries the factors behind its score.
 */
export async function getListingIntelligence(id) {
  return await apiClient.get(`/inventory/${id}/intelligence`);
}

export default { getListingIntelligence };
