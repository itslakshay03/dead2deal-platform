/**
 * Dead2Deal API Client Service
 * 
 * Provides robust HTTP transport, JWT access & refresh token management,
 * automated 401 retry interceptors, and user-friendly error normalization
 * for connecting the React frontend to the Dead2Deal Express API.
 */

// VITE_API_BASE_URL is set at build time. When it is missing (which is the case on the
// deployed preview, where no API is hosted yet) we fall back to the local dev server, but we
// remember that no address was configured so the UI can say "not connected" instead of
// showing a visitor a connection error that looks like a crash.
const CONFIGURED_API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? import.meta.env.VITE_API_BASE_URL
  : '';

export const apiConfig = {
  baseUrl: (CONFIGURED_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, ''),
  isConfigured: Boolean(CONFIGURED_API_BASE_URL),
};

const API_BASE_URL = apiConfig.baseUrl;

// The session itself lives in httpOnly cookies the browser sends automatically. This marker only
// records "we believe there is a session", so the app can rehydrate without a flash; it is not a
// credential and carries nothing an attacker could reuse. The old token keys are kept only so a
// stale one can be cleared out of a browser that still has them.
const SESSION_MARKER_KEY = 'dead2deal_session';
const LEGACY_ACCESS_TOKEN_KEY = 'dead2deal_access_token';
const LEGACY_REFRESH_TOKEN_KEY = 'dead2deal_refresh_token';

class ApiClient {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.isRefreshing = false;
    this.refreshSubscribers = [];
  }

  // Tokens are no longer readable here on purpose: they are httpOnly cookies now.
  getAccessToken() {
    return null;
  }

  getRefreshToken() {
    return null;
  }

  setTokens() {
    try {
      // Clear anything a previous build left behind, then remember only that a session exists.
      localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
      localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY);
      localStorage.setItem(SESSION_MARKER_KEY, '1');
    } catch (err) {
      console.warn('Failed to record the session marker:', err);
    }
  }

  clearTokens() {
    try {
      localStorage.removeItem(SESSION_MARKER_KEY);
      localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
      localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY);
    } catch (err) {
      console.warn('Failed to clear authentication tokens from localStorage:', err);
    }
  }

  hasTokens() {
    try {
      return localStorage.getItem(SESSION_MARKER_KEY) === '1';
    } catch {
      return false;
    }
  }

  /**
   * Central HTTP Request method with automatic token injection and 401 refresh handling.
   */
  async request(endpoint, options = {}, retryOn401 = true) {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers = {
      // The browser must set the multipart boundary itself.
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    };


    let response;
    // A request with no answer must not hang the screen forever: without this a stalled network
    // leaves a spinner running and the user with no idea whether anything happened.
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutMs = options.timeoutMs || 20000;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      response = await fetch(url, {
        ...options,
        // The session is a cookie, so it has to be sent with the request.
        credentials: 'include',
        headers,
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (timer) clearTimeout(timer);
    } catch (networkError) {
      if (timer) clearTimeout(timer);
      if (networkError?.name === 'AbortError') {
        const timeoutError = new Error('The platform took too long to answer. Check your connection and try again.');
        timeoutError.isNetworkError = true;
        timeoutError.status = 0;
        timeoutError.isTimeout = true;
        throw timeoutError;
      }
      // Two different situations, and a visitor should be able to tell them apart: a build
      // that was never pointed at an API (the deployed preview today) and a build whose API
      // is configured but not answering.
      const error = new Error(
        apiConfig.isConfigured
          ? 'The platform server could not be reached. Check your connection and try again.'
          : 'This preview has no backend connected yet, so nothing can be loaded.'
      );
      error.isNetworkError = true;
      error.apiNotConfigured = !apiConfig.isConfigured;
      error.status = 0;
      throw error;
    }

    // Attempt automatic refresh if 401 Unauthorized occurs on authenticated endpoint
    if (response.status === 401 && retryOn401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh') && !endpoint.includes('/auth/register')) {
      {
        try {
          const refreshRes = await this.refreshToken();
          if (refreshRes && refreshRes.accessToken) {
            // The refreshed cookie travels with the retry; no header to set.
            return this.request(endpoint, { ...options, headers }, false);
          }
        } catch {
          // Refresh failed - session has expired. Leave a note so the sign-in page can say why
          // the user was dropped there instead of appearing for no reason.
          this.clearTokens();
          try {
            localStorage.setItem('dead2deal_session_expired', '1');
          } catch {
            // Storage is unavailable; the redirect still happens, only the note is lost.
          }
          const sessionError = new Error('Your session has expired. Please sign in again.');
          sessionError.status = 401;
          sessionError.sessionExpired = true;
          throw sessionError;
        }
      }
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Extract most user-friendly error message
      let message = data.message;
      if (!message && data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
        message = data.errors[0].message;
      }
      if (!message) {
        if (response.status === 401) message = 'Invalid email or password.';
        else if (response.status === 403) message = 'You do not have permission to access this resource.';
        else if (response.status === 404) message = 'Requested resource was not found.';
        else if (response.status === 409) message = 'A record with this information already exists.';
        else message = 'An unexpected server error occurred. Please try again.';
      }

      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  }

  // HTTP Method Verbs
  async get(endpoint, options = {}) {
    return this.request(endpoint, { method: 'GET', ...options });
  }

  async post(endpoint, body = {}, options = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      ...options,
    });
  }

  async put(endpoint, body = {}, options = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      ...options,
    });
  }

  async patch(endpoint, body = {}, options = {}) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
      ...options,
    });
  }

  async postForm(endpoint, formData, options = {}) {
    return this.request(endpoint, { method: 'POST', body: formData, ...options });
  }

  async delete(endpoint, options = {}) {
    return this.request(endpoint, { method: 'DELETE', ...options });
  }

  // Health
  async checkHealth() {
    // The banner that reads this must decide quickly: a slow answer is not the same as no
    // platform, and a 20s wait would flash a false alarm on every cold start.
    return this.get('/health', { timeoutMs: 6000 });
  }

  // Auth Operations
  async login({ email, password, portal }) {
    const response = await this.post('/auth/login', {
      email,
      password,
      portal: portal === 'admin' ? 'admin' : undefined,
    });

    if (response.accessToken && response.refreshToken) {
      this.setTokens(response.accessToken, response.refreshToken);
    }
    return response;
  }

  async register(registrationData) {
    const response = await this.post('/auth/register', registrationData);

    if (response.accessToken && response.refreshToken) {
      this.setTokens(response.accessToken, response.refreshToken);
    }
    return response;
  }

  async logout() {
    try {
      // The server clears the cookies and revokes the stored refresh token it finds in them.
      await this.post('/auth/logout', {}, { headers: {} });
    } catch {
      // Ignore network errors on logout
    } finally {
      this.clearTokens();
    }
    return { success: true };
  }

  async getMe() {
    return this.get('/auth/me');
  }

  async refreshToken() {
    // The refresh token is an httpOnly cookie; the server reads it and hands back a new pair.
    const response = await this.post('/auth/refresh', {}, { headers: {} });
    // Nothing is stored here: the new cookies arrived with the response and the browser keeps them.
    return response;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
