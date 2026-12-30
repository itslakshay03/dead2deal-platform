import { apiClient } from './apiClient.js';

export async function getOrderReviewState(orderId) {
  return await apiClient.get(`/reviews/order/${orderId}`);
}

export async function submitReview({ orderId, rating, comment }) {
  return await apiClient.post('/reviews', { orderId, rating, comment });
}

export default { getOrderReviewState, submitReview };
