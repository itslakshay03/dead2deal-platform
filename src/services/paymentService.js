import { apiClient } from './apiClient.js';

export async function getPaymentConfig() {
  return await apiClient.get('/payments/config');
}

export async function listPayments() {
  const res = await apiClient.get('/payments?limit=100');
  return res.payments || [];
}

export async function createPaymentIntent(orderId, idempotencyKey) {
  const res = await apiClient.post('/payments/intent', { orderId, idempotencyKey });
  return res.payment;
}

/** Test mode only; the server answers 404 when the gateway is live. */
export async function simulatePayment(paymentId) {
  return await apiClient.post(`/payments/${paymentId}/simulate`, {});
}

export async function releasePayment(paymentId) {
  return await apiClient.post(`/payments/${paymentId}/release`, {});
}

export async function refundPayment(paymentId, reason) {
  return await apiClient.post(`/payments/${paymentId}/refund`, { reason });
}

export async function getPayouts() {
  const res = await apiClient.get('/payments/payouts');
  return res.payouts || [];
}

export default {
  getPaymentConfig,
  listPayments,
  createPaymentIntent,
  simulatePayment,
  releasePayment,
  refundPayment,
  getPayouts,
};
