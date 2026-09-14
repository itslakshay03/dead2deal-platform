import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationsProvider } from './context/NotificationsContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LandingPage from './pages/LandingPage/LandingPage';

// Auth pages (eager — small and needed immediately)
import LoginPage          from './pages/Auth/LoginPage';
import SignupPage         from './pages/Auth/SignupPage';
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage';

// Lazy-loaded feature pages
const MarketplacePage     = React.lazy(() => import('./pages/Marketplace/MarketplacePage'));
const ProductDetailPage   = React.lazy(() => import('./pages/ProductDetail/ProductDetailPage'));
const SellerDashboardPage = React.lazy(() => import('./pages/SellerDashboard/SellerDashboardPage'));
const InventoryPage       = React.lazy(() => import('./pages/Inventory/InventoryPage'));
const AddInventoryPage    = React.lazy(() => import('./pages/Inventory/AddInventoryPage'));
const OffersPage          = React.lazy(() => import('./pages/Offers/OffersPage'));
const OfferDetailPage     = React.lazy(() => import('./pages/Offers/OfferDetailPage'));
const CreateRFQPage       = React.lazy(() => import('./pages/Offers/CreateRFQPage'));
const BuyerMatchingPage   = React.lazy(() => import('./pages/BuyerMatching/BuyerMatchingPage'));
const BuyerDetailPage     = React.lazy(() => import('./pages/BuyerMatching/BuyerDetailPage'));
const DemandPage          = React.lazy(() => import('./pages/Demand/DemandPage'));
const AnalyticsPage       = React.lazy(() => import('./pages/Analytics/AnalyticsPage'));
const AnalyticsDetailPage = React.lazy(() => import('./pages/Analytics/AnalyticsDetailPage'));
const NotificationsPage   = React.lazy(() => import('./pages/Notifications/NotificationsPage'));

const Spinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#f9fafb' }}>
    <div style={{ width: 40, height: 40, border: '3px solid #e5e7eb', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
  </div>
);

function NotFound() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      minHeight: '80vh', gap: '16px', fontFamily: 'Inter, sans-serif', background: '#f9fafb', color: '#111827'
    }}>
      <div style={{ width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(135deg, #059669, #10b981)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🔍</div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Page Not Found</h1>
      <p style={{ color: '#6b7280', margin: 0 }}>The page you are looking for does not exist.</p>
      <a href="/" style={{ color: '#059669', fontWeight: 600, marginTop: 8 }}>← Back to Home</a>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* AuthProvider wraps all routes so every component can useAuth() */}
      <AuthProvider>
        <NotificationsProvider>
        <React.Suspense fallback={<Spinner />}>
          <Routes>
            {/* ── Public pages ── */}
            <Route path="/"               element={<LandingPage />} />
            <Route path="/marketplace"    element={<MarketplacePage />} />
            <Route path="/marketplace/:id" element={<ProductDetailPage />} />

            {/* ── Auth pages ── */}
            <Route path="/login"           element={<LoginPage />} />
            <Route path="/signup"          element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* ── Protected: Seller Dashboard ── */}
            <Route
              path="/dashboard/*"
              element={
                <ProtectedRoute requiredRole="seller">
                  <SellerDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* ── Protected: Inventory Management (Phase 6) ──
                /inventory     → InventoryPage (list)
                /inventory/new → AddInventoryPage (create)
                Buyers → /marketplace | Unauthenticated → /login
            ── */}
            <Route
              path="/inventory"
              element={
                <ProtectedRoute requiredRole="seller">
                  <InventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/inventory/new"
              element={
                <ProtectedRoute requiredRole="seller">
                  <AddInventoryPage />
                </ProtectedRoute>
              }
            />

            {/* ── Protected: Offers & RFQs — accessible by both seller and buyer ──
                Seller → sees incoming requests + DashboardLayout
                Buyer  → sees their own requests + PublicNavbar
                Unauthenticated → /login
            ── */}
            <Route
              path="/offers"
              element={
                <ProtectedRoute>
                  <OffersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/offers/rfq/new/:productId"
              element={
                <ProtectedRoute>
                  <CreateRFQPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/offers/rfq/:id"
              element={
                <ProtectedRoute>
                  <OfferDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/offers/:id"
              element={
                <ProtectedRoute>
                  <OfferDetailPage />
                </ProtectedRoute>
              }
            />

            {/* ── Protected: Buyer Matching — seller only ── */}
            <Route
              path="/buyer-matching"
              element={
                <ProtectedRoute requiredRole="seller">
                  <BuyerMatchingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer-matching/:id"
              element={
                <ProtectedRoute requiredRole="seller">
                  <BuyerDetailPage />
                </ProtectedRoute>
              }
            />

            {/* ── Protected: Demand Discovery — buyer only ── */}
            <Route
              path="/demand"
              element={
                <ProtectedRoute requiredRole="buyer">
                  <DemandPage />
                </ProtectedRoute>
              }
            />

            {/* ── Protected: Recovery Analytics — seller only ── */}
            <Route
              path="/analytics"
              element={
                <ProtectedRoute requiredRole="seller">
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics/:id"
              element={
                <ProtectedRoute requiredRole="seller">
                  <AnalyticsDetailPage />
                </ProtectedRoute>
              }
            />

            {/* ── Notifications ── */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* ── Fallback ── */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </React.Suspense>
        </NotificationsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
