import { apiClient } from './apiClient.js';

/** Counts and recent activity for the signed-in seller, from their own rows. */
export async function getSellerDashboard() {
  return await apiClient.get('/seller/dashboard');
}

export default { getSellerDashboard };
