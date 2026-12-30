import { apiClient } from './apiClient.js';

export async function getMyCompany() {
  const res = await apiClient.get('/company');
  return res.company;
}

export async function saveCompany(data) {
  const res = await apiClient.post('/company', data);
  return res.company;
}

export async function submitGstin({ gstin, legalName }) {
  return await apiClient.post('/company/gstin', { gstin, legalName });
}

export async function getVerificationQueue(status = 'PENDING') {
  const res = await apiClient.get(`/admin/verifications?status=${encodeURIComponent(status)}`);
  return res.companies || [];
}

export async function reviewVerification(id, { decision, note }) {
  const res = await apiClient.post(`/admin/verifications/${id}/review`, { decision, note });
  return res.company;
}

export default { getMyCompany, saveCompany, submitGstin, getVerificationQueue, reviewVerification };
