/**
 * Dead2Deal Authentication Service (Phase 19)
 * 
 * Integrates the React frontend with the Dead2Deal Express API & JWT authentication backend.
 * Provides normalized user profiles, role mapping, and session persistence.
 */

import { apiClient } from './apiClient.js';
import { formatDate, formatTime, formatDateTime } from '../utils/datetime';

const STORAGE_KEY = 'dead2deal_auth';

/**
 * Normalizes backend user payloads to match existing Dead2Deal UI expectations.
 * Zero passwords or sensitive hashes are ever stored or exposed.
 */
export function normalizeUser(backendUser) {
  if (!backendUser) return null;

  const rawRole = (backendUser.role || '').toUpperCase();
  const normalizedRole = rawRole.toLowerCase(); // 'seller', 'buyer', 'admin'

  // The session endpoints answer with a Company row (companyName) or a { name } summary;
  // reading only .name left accounts that have a company showing "Company not provided".
  const companyName = backendUser.company
    ? (typeof backendUser.company === 'object'
        ? (backendUser.company.companyName || backendUser.company.name || backendUser.company.legalName || '')
        : backendUser.company)
    : '';

  const initials = (backendUser.name || 'User')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U';

  // White initials on these tints: #059669 read 3.8:1 and #0284c7 3.6:1, both under the 4.5:1
  // small text needs. These are the same hues, dark enough to pass.
  const avatarColor =
    rawRole === 'SELLER'
      ? '#047857'
      : rawRole === 'ADMIN'
      ? '#0f172a'
      : '#0369a1';

  return {
    id: backendUser.id,
    email: backendUser.email,
    name: backendUser.name,
    phone: backendUser.phone || '',
    role: normalizedRole,
    rawRole: rawRole,
    company: companyName,
    companyDetails: typeof backendUser.company === 'object' ? backendUser.company : null,
    status: backendUser.status || 'ACTIVE',
    verified: true,
    initials,
    avatarColor,
    memberSince: backendUser.createdAt
      ? formatDate(backendUser.createdAt)
      : 'Jan 2024',
  };
}

/* ── Local session helpers ── */
export function saveSession(user) {
  try {
    const sessionData = normalizeUser(user);
    if (sessionData) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
    }
  } catch (err) {
    console.warn('Failed to save session to localStorage:', err);
  }
}

/**
 * Listing drafts are keyed per account (`d2d_inventory_draft:<userId>`). They are the account's
 * own unsaved typing, so signing out removes them: the next person on this browser must not find
 * the previous seller's half-written listing waiting for them.
 */
export function clearInventoryDrafts() {
  try {
    const doomed = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('d2d_inventory_draft')) doomed.push(key);
    }
    doomed.forEach((key) => localStorage.removeItem(key));
  } catch (err) {
    console.warn('Failed to clear listing drafts:', err);
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    apiClient.clearTokens();
    clearInventoryDrafts();
  } catch (err) {
    console.warn('Failed to clear session:', err);
  }
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/* ── Authentication Operations ── */

/**
 * Signs in a user (BUYER or SELLER) via standard /login.
 * Administrator accounts are prevented from logging in through this endpoint.
 */
export async function loginWithEmail(email, password, portal = 'user') {
  try {
    const response = await apiClient.login({
      email,
      password,
      portal: portal === 'admin' ? 'admin' : undefined,
    });

    const user = normalizeUser(response.user);
    saveSession(user);
    return { success: true, user };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'Invalid email or password.',
      status: err.status,
    };
  }
}

/**
 * Signs in an administrator via dedicated /admin-login portal.
 */
export async function loginAdmin(email, password) {
  try {
    const response = await apiClient.login({
      email,
      password,
      portal: 'admin',
    });

    const user = normalizeUser(response.user);
    saveSession(user);
    return { success: true, user };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'Access denied. Invalid administrator credentials.',
      status: err.status,
    };
  }
}

/**
 * Registers a new BUYER or SELLER account with backend API.
 */
export async function registerUser(formData) {
  try {
    const roleUpper = (formData.role || 'buyer').toUpperCase();

    const payload = {
      email: formData.email,
      password: formData.password,
      name: formData.name,
      phone: formData.phone || undefined,
      role: roleUpper,
      companyName: formData.company || undefined,
      companyCity: formData.location || undefined,
    };

    const response = await apiClient.register(payload);
    const user = normalizeUser(response.user);
    saveSession(user);
    return { success: true, user };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'Registration failed. Please try again.',
      status: err.status,
    };
  }
}

/**
 * Fetches the currently authenticated profile from GET /api/auth/me.
 */
export async function getCurrentUser() {
  try {
    if (!apiClient.hasTokens()) {
      return null;
    }
    const response = await apiClient.getMe();
    const user = normalizeUser(response.user);
    saveSession(user);
    return user;
  } catch (err) {
    // Only an answered "this session is not valid" ends the session. A timeout, a dropped
    // connection or a 5xx from a cold API says nothing about the token, and treating it as a
    // logout signed people out mid-session while the platform was stalling.
    if (err?.status === 401 || err?.status === 403) {
      clearSession();
      return null;
    }
    throw err;
  }
}

/**
 * Logs out user, revokes refresh token on backend, and clears local tokens.
 */
export async function logout() {
  try {
    await apiClient.logout();
  } finally {
    clearSession();
  }
}

/**
 * Request a password reset link. The API always answers the same way, whether or not the
 * address belongs to an account.
 */
export async function sendPasswordReset(email) {
  try {
    const res = await apiClient.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
    return { success: true, message: res.message, delivery: res.delivery || null };
  } catch (err) {
    return { success: false, error: err.message || 'Could not send the reset link. Please try again.' };
  }
}

/**
 * Set a new password using the token from the reset email.
 */
export async function resetPasswordWithToken(token, password) {
  try {
    const res = await apiClient.post('/auth/reset-password', { token, password });
    return { success: true, message: res.message };
  } catch (err) {
    return { success: false, error: err.message || 'This reset link is invalid or has expired.' };
  }
}
