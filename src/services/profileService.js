import { apiClient } from './apiClient.js';

/**
 * The signed-in person's own account details.
 *
 * Name and phone only: the email is the sign-in identity and changes through its own
 * verification flow, and a GSTIN goes through company verification.
 */
export async function updateProfile({ name, phone }) {
  const payload = {};
  if (typeof name === 'string' && name.trim()) payload.name = name.trim();
  if (typeof phone === 'string') payload.phone = phone.trim();
  const res = await apiClient.patch('/auth/me', payload);
  return res.user;
}

export default updateProfile;
