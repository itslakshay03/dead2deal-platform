import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * ProtectedRoute — Redirects unauthenticated users to /login.
 * Optionally restricts by role: requiredRole="seller" | "buyer"
 * Preserves the attempted URL so we can redirect back after login.
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, role, isLoading } = useAuth();
  const location = useLocation();

  // While session is being rehydrated from localStorage, show nothing
  if (isLoading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', background: '#f9fafb'
      }}>
        <div style={{
          width: 36, height: 36,
          border: '3px solid #e5e7eb',
          borderTopColor: '#059669',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && role !== requiredRole) {
    // Authenticated but wrong role — send to their home
    return <Navigate to={role === 'seller' ? '/dashboard' : '/marketplace'} replace />;
  }

  return children;
}
