import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  loginWithEmail,
  loginAdmin as authLoginAdmin,
  registerUser,
  sendPasswordReset,
  resetPasswordWithToken,
  logout as authLogout,
  getStoredSession,
  getCurrentUser,
  clearSession,
} from '../services/authService';
import { apiClient } from '../services/apiClient';

/* ── Context ── */
const AuthContext = createContext(null);

/* ── Provider ── */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredSession());
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getStoredSession() && apiClient.hasTokens()));
  const [isLoading, setIsLoading] = useState(true);

  // Rehydrate & verify session with backend on mount
  useEffect(() => {
    let isMounted = true;

    async function rehydrateSession() {
      if (!apiClient.hasTokens()) {
        if (isMounted) {
          clearSession();
          setUser(null);
          setIsAuthenticated(false);
          setIsLoading(false);
        }
        return;
      }

      try {
        const verifiedUser = await getCurrentUser();
        if (isMounted) {
          if (verifiedUser) {
            setUser(verifiedUser);
            setIsAuthenticated(true);
          } else {
            setUser(null);
            setIsAuthenticated(false);
          }
        }
      } catch (err) {
        console.warn('Session verification warning:', err.message);
        if (isMounted) {
          // A network failure, a timeout or a 5xx means the platform could not answer; it does
          // not mean the person is signed out. Only the API's own 401/403 ends the session, so a
          // stalled API no longer bounces a signed-in seller to /login with their session wiped.
          const sessionRejected = err?.status === 401 || err?.status === 403;
          const cached = getStoredSession();
          if (!sessionRejected && cached) {
            setUser(cached);
            setIsAuthenticated(true);
          } else {
            clearSession();
            setUser(null);
            setIsAuthenticated(false);
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    rehydrateSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await loginWithEmail(email, password, 'user');
    if (result.success) {
      setUser(result.user);
      setIsAuthenticated(true);
    }
    return result;
  }, []);

  const loginAdmin = useCallback(async (email, password) => {
    const result = await authLoginAdmin(email, password);
    if (result.success) {
      setUser(result.user);
      setIsAuthenticated(true);
    }
    return result;
  }, []);

  const register = useCallback(async (formData) => {
    const result = await registerUser(formData);
    if (result.success) {
      setUser(result.user);
      setIsAuthenticated(true);
    }
    return result;
  }, []);

  const forgotPassword = useCallback(async (email) => {
    return sendPasswordReset(email);
  }, []);

  const resetPassword = useCallback(async (token, password) => {
    return resetPasswordWithToken(token, password);
  }, []);

  const logout = useCallback(async () => {
    await authLogout();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const value = {
    user,
    isAuthenticated,
    isLoading,
    role: user?.role || null,
    rawRole: user?.rawRole || null,
    isSeller: user?.role === 'seller',
    isBuyer: user?.role === 'buyer',
    isAdmin: user?.role === 'admin',
    login,
    loginAdmin,
    register,
    forgotPassword,
    resetPassword,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/* ── Hook ── */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
