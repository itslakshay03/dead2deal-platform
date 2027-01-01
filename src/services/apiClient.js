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

const ACCESS_TOKEN_KEY = 'dead2deal_access_token';
const REFRESH_TOKEN_KEY = 'dead2deal_refresh_token';

class ApiClient {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.isRefreshing = false;
    this.refreshSubscribers = [];
  }

  getAccessToken() {
    try {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  getRefreshToken() {
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  setTokens(accessToken, refreshToken) {
    try {
      if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch (err) {
      console.warn('Failed to save authentication tokens to localStorage:', err);
    }
  }

  clearTokens() {
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch (err) {
      console.warn('Failed to clear authentication tokens from localStorage:', err);
    }
  }

  hasTokens() {
    return Boolean(this.getAccessToken() || this.getRefreshToken());
  }

  /**
   * Central HTTP Request method with automatic token injection and 401 refresh handling.
   */
  async request(endpoint, options = {}, retryOn401 = true) {
    // While a token refresh is in flight, hold new requests until it finishes: sending them now
    // only produces a batch of 401s for tokens we already know are being replaced.
    if (this.refreshPromise && !endpoint.includes('/auth/')) {
      await this.refreshPromise.catch(() => null);
    }
    // A token that has already expired is refreshed before the request goes out, so a screen that
    // fires five calls at once does not produce five 401s.
    if (!endpoint.includes('/auth/') && this.getRefreshToken() && this.isAccessTokenExpired()) {
      try { await this.refreshToken(); } catch { /* the request below will surface the 401 */ }
    }
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers = {
      // The browser must set the multipart boundary itself.
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    };

    const token = this.getAccessToken();
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response;
    // A request with no answer must not hang the screen forever: without this a stalled network
    // leaves a spinner running and the user with no idea whether anything happened.
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutMs = options.timeoutMs || 20000;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      response = await fetch(url, {
        ...options,
        headers,
        // A read after a write has to come from the server, not from a cached copy of the screen's
        // last answer: a list could still show the old status straight after a successful change.
        ...((options.method || 'GET').toUpperCase() === 'GET' ? { cache: 'no-store' } : {}),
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
      const refreshToken = this.getRefreshToken();
      if (refreshToken) {
        try {
          // Requests that hit a 401 while a refresh is already running wait for that same refresh
          // instead of each starting its own. Five parallel calls used to mean five 401s and five
          // refresh attempts, which the API throttles.
          const refreshRes = await this.refreshToken();
          if (refreshRes && refreshRes.accessToken) {
            // Retry the original request with the new access token
            headers['Authorization'] = `Bearer ${refreshRes.accessToken}`;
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
          // Tell the app the session is gone, so it can send the person to sign in with the page
          // they were on remembered, instead of leaving them on a screen that will keep failing.
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dead2deal:session-expired'));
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
        // A 403 whose body is not our JSON comes from the host's web application firewall, not from
        // the API: an apostrophe or a semicolon in a search box trips it and the browser would
        // otherwise be handed an HTML block page. Say what happened and how to get past it.
        const blockedByWaf = response.status === 403 && !data?.message;
        if (blockedByWaf) {
          message = 'That request was blocked by the site\'s security layer, usually because the search text contains characters like quotes, semicolons or angle brackets. Remove them and try again.';
        } else if (response.status === 401) message = 'Invalid email or password.';
        else if (response.status === 403) message = 'You do not have permission to access this resource.';
        else if (response.status === 404) message = 'Requested resource was not found.';
        else if (response.status === 409) message = 'A record with this information already exists.';
        else message = 'An unexpected server error occurred. Please try again.';
      }

      // A 500's sentence points at "the request id below", and the id travels in the body and in
      // the X-Request-Id header. It was being dropped here, so the banner promised a number that
      // was never printed. The id is now part of the message the screens show, and on the error.
      const requestId = data?.requestId || response.headers.get('x-request-id') || null;
      if (requestId && /request id/i.test(String(message))) {
        message = `${String(message).replace(/\s*The request id below identifies it\.?/i, '')} If you contact support, quote request id ${requestId}.`;
      }

      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      error.requestId = requestId;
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
    // One health request per page load, however many components ask. The banner used to fire it
    // again whenever it remounted, which read as two calls in the network log.
    if (!this._healthPromise) {
      this._healthPromise = this.get('/health', { timeoutMs: 6000 }).catch((err) => {
        this._healthPromise = null;
        throw err;
      });
    }
    return this._healthPromise;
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
    const refreshToken = this.getRefreshToken();
    try {
      // The access token goes with it: the server ends the session it names, so the token cannot
      // be replayed for the rest of its lifetime. Without the header it only had the refresh token
      // to work with, and the access token stayed valid.
      await this.post('/auth/logout', { refreshToken });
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

  /** True when the stored access token is missing, unreadable or past its expiry. */
  isAccessTokenExpired(skewSeconds = 20) {
    const token = this.getAccessToken();
    if (!token) return true;
    const payload = String(token).split('.')[1];
    if (!payload) return false; // not a JWT we can read; let the server decide
    try {
      const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
      if (!json?.exp) return false;
      return Date.now() >= (Number(json.exp) - skewSeconds) * 1000;
    } catch {
      return false;
    }
  }

  async refreshToken() {
    // One refresh at a time. A page that loads ten requests with an expired token used to fire ten
    // refreshes, which the API throttles and the console shows as a wall of 401s.
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = this.performRefresh().finally(() => { this.refreshPromise = null; });
    return this.refreshPromise;
  }

  async performRefresh() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      const error = new Error('No refresh token available');
      error.status = 401;
      throw error;
    }

    const response = await this.post(
      '/auth/refresh',
      { refreshToken },
      { headers: {} }
    );

    if (response.accessToken) {
      try {
        localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
      } catch (err) {
        console.warn('Failed to update accessToken in localStorage:', err);
      }
    }
    return response;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
