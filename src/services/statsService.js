import { apiClient } from './apiClient.js';

/**
 * Real platform counts for the landing page. Returns null when the API cannot answer,
 * so the page shows nothing rather than invented numbers.
 */
export async function getPlatformStats() {
  try {
    const res = await apiClient.get('/stats');
    return res?.stats ?? null;
  } catch (err) {
    console.warn('Platform stats unavailable:', err.message);
    return null;
  }
}

export default { getPlatformStats };
