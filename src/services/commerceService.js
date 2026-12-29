import { apiClient } from './apiClient.js';

export const commerceService = {
  getCart: () => apiClient.get('/commerce/cart'),
  setCartItem: (inventoryItemId, quantity) =>
    apiClient.put('/commerce/cart/items', { inventoryItemId, quantity }),
  removeCartItem: (inventoryItemId) =>
    apiClient.delete(`/commerce/cart/items/${encodeURIComponent(inventoryItemId)}`),
  clearCart: () => apiClient.delete('/commerce/cart'),
  getWishlist: () => apiClient.get('/commerce/wishlist'),
  addWishlistItem: (inventoryItemId) =>
    apiClient.put('/commerce/wishlist/items', { inventoryItemId }),
  removeWishlistItem: (inventoryItemId) =>
    apiClient.delete(`/commerce/wishlist/items/${encodeURIComponent(inventoryItemId)}`),
};

export default commerceService;
