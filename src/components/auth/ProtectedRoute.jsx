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
    const loginPath = requiredRole === 'admin' ? '/admin-login' : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (requiredRole && role?.toLowerCase() !== requiredRole?.toLowerCase()) {
    // Signed in, but this page is not for this account. A silent redirect to the home page reads
    // as a broken link: say what the page is for and offer the way on.
    const userRole = role?.toLowerCase();
    // "a admin" was on screen. The article follows the sound, not the spelling.
    const article = (word) => (/^[aeiou]/i.test(word || '') ? 'an' : 'a');
    const home = userRole === 'admin' ? '/admin' : (userRole === 'seller' ? '/dashboard' : '/buyer-dashboard');
    const page = requiredRole === 'seller' ? 'the seller workspace' : 'the buyer demand board';
    return (
      <div style={{ maxWidth: 520, margin: '12vh auto', padding: '0 24px', textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 10px' }}>
          This page is for {requiredRole} accounts
        </h1>
        <p style={{ color: '#475569', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 18px' }}>
          You are signed in as {article(userRole)} {userRole || 'visitor'}, and {page} belongs to {article(requiredRole)} {requiredRole} account.
          Your own workspace is one click away.
        </p>
        <a href={home} style={{ display: 'inline-block', background: '#0b7a4b', color: '#fff', textDecoration: 'none', padding: '10px 18px', borderRadius: 9, fontWeight: 700 }}>
          Go to my workspace
        </a>
      </div>
    );
  }

  return children;
}
