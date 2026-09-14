import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  loginWithEmail,
  registerUser,
  sendPasswordReset,
  logout as authLogout,
  getStoredSession,
} from '../services/authService';

/* ── Context ── */
const AuthContext = createContext(null);

/* ── Provider ── */
export function AuthProvider({ children }) {
  const [user, setUser]               = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading]     = useState(true); // true while reading localStorage

  // Rehydrate session on mount
  useEffect(() => {
    const stored = getStoredSession();
    if (stored) {
      setUser(stored);
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await loginWithEmail(email, password);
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

  const logout = useCallback(() => {
    authLogout();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const value = {
    user,
    isAuthenticated,
    isLoading,
    role: user?.role || null,
    isSeller: user?.role === 'seller',
    isBuyer:  user?.role === 'buyer',
    login,
    register,
    forgotPassword,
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
