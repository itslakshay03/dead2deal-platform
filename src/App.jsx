import React from 'react';
import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { CommerceProvider } from './context/CommerceContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ScrollToTop from './components/layout/ScrollToTop';
import SessionExpiryGuard from './components/auth/SessionExpiryGuard';
import CookieConsent from './components/ui/CookieConsent';
import BackendStatusBanner from './components/system/BackendStatusBanner';
import EmailVerificationBanner from './components/system/EmailVerificationBanner';
import { useRouteTitle } from './hooks/useRouteTitle';
import { titleForPath } from './content/pageTitles';
import LandingPage from './pages/LandingPage/LandingPage';

// Auth pages (eager — small and needed immediately)
import LoginPage          from './pages/Auth/LoginPage';
import AdminLoginPage     from './pages/Auth/AdminLoginPage';
import SignupPage         from './pages/Auth/SignupPage';
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage';
import ResetPasswordPage  from './pages/Auth/ResetPasswordPage';
import VerifyEmailPage    from './pages/Auth/VerifyEmailPage';

// Lazy-loaded feature pages
const MarketplacePage     = React.lazy(() => import('./pages/Marketplace/MarketplacePage'));
const ProductDetailPage   = React.lazy(() => import('./pages/ProductDetail/ProductDetailPage'));
const SellerDashboardPage = React.lazy(() => import('./pages/SellerDashboard/SellerDashboardPage'));
const BuyerDashboardPage  = React.lazy(() => import('./pages/BuyerDashboard/BuyerDashboardPage'));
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

// New Public & Utility Pages (Phase 13)
const HowItWorksPage      = React.lazy(() => import('./pages/Public/HowItWorksPage'));
const ResourcesPage       = React.lazy(() => import('./pages/Public/ResourcesPage'));
const AboutPage           = React.lazy(() => import('./pages/Public/AboutPage'));
const ContactPage         = React.lazy(() => import('./pages/Public/ContactPage'));
const FAQPage             = React.lazy(() => import('./pages/Public/FAQPage'));
const TermsPage           = React.lazy(() => import('./pages/Public/TermsPage'));
const PrivacyPage         = React.lazy(() => import('./pages/Public/PrivacyPage'));
const RefundPolicyPage    = React.lazy(() => import('./pages/Public/RefundPolicyPage'));
const PolicyPage          = React.lazy(() => import('./pages/Public/PolicyPage'));
const NotFoundPage        = React.lazy(() => import('./pages/NotFound/NotFoundPage'));

// New Buyer Pages (Phase 13)
const CartPage            = React.lazy(() => import('./pages/Cart/CartPage'));
const WishlistPage        = React.lazy(() => import('./pages/Wishlist/WishlistPage'));

// New Dual & Seller Pages (Phase 13)
const OrdersPage          = React.lazy(() => import('./pages/Orders/OrdersPage'));
const OrderDetailPage     = React.lazy(() => import('./pages/Orders/OrderDetailPage'));
const ProfilePage         = React.lazy(() => import('./pages/Profile/ProfilePage'));
const PublicSellerProfilePage = React.lazy(() => import('./pages/Profile/PublicSellerProfilePage'));
const SellerSettingsPage  = React.lazy(() => import('./pages/SellerDashboard/SellerSettingsPage'));

// Admin Operations Portal Pages (Phase 17)
const AdminOverviewPage      = React.lazy(() => import('./pages/Admin/AdminOverviewPage'));
const AdminUsersPage         = React.lazy(() => import('./pages/Admin/AdminUsersPage'));
const AdminBuyersPage        = React.lazy(() => import('./pages/Admin/AdminBuyersPage'));
const AdminSellersPage       = React.lazy(() => import('./pages/Admin/AdminSellersPage'));
const AdminInventoryPage     = React.lazy(() => import('./pages/Admin/AdminInventoryPage'));
const AdminKYCPage           = React.lazy(() => import('./pages/Admin/AdminKYCPage'));
const AdminRFQsPage          = React.lazy(() => import('./pages/Admin/AdminRFQsPage'));
const AdminOffersPage        = React.lazy(() => import('./pages/Admin/AdminOffersPage'));
const AdminOrdersPage        = React.lazy(() => import('./pages/Admin/AdminOrdersPage'));
const AdminDisputesPage      = React.lazy(() => import('./pages/Admin/AdminDisputesPage'));
const AdminAnalyticsPage     = React.lazy(() => import('./pages/Admin/AdminAnalyticsPage'));
const AdminNotificationsPage = React.lazy(() => import('./pages/Admin/AdminNotificationsPage'));
const AdminAuditLogsPage     = React.lazy(() => import('./pages/Admin/AdminAuditLogsPage'));
const AdminSettingsPage      = React.lazy(() => import('./pages/Admin/AdminSettingsPage'));

/**
 * What a page shows while its code is still arriving.
 *
 * A lazy route used to spin forever with no navigation when its chunk never came back (a cold
 * start on the host, a dropped request). Twelve seconds in, this says so and offers a way out,
 * instead of leaving a blank page that looks like a dead site.
 */
function SlowRouteNotice() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timer);
  }, []);

  if (!slow) return <Spinner />;

  return (
    <div role="alert" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif', background: '#f9fafb' }}>
      <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0 }}>This page is taking longer than it should</h1>
      <p style={{ color: '#475569', fontSize: 14, maxWidth: 420, margin: 0 }}>
        The page has not finished loading. Your account is unaffected and nothing has been saved twice.
        Try again, and if it keeps happening, come back in a minute.
      </p>
      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{ background: '#047857', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontWeight: 700, cursor: 'pointer' }}
        >
          Try again
        </button>
        <a
          href={`${import.meta.env.BASE_URL || '/'}marketplace`}
          style={{ border: '1px solid #e5e7eb', background: '#fff', color: '#0f172a', borderRadius: 8, padding: '10px 18px', fontWeight: 700, textDecoration: 'none' }}
        >
          Go to the marketplace
        </a>
      </div>
    </div>
  );
}

const Spinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#f9fafb' }}>
    <div style={{ width: 40, height: 40, border: '3px solid #e5e7eb', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
  </div>
);


function RouteTitle() {
  useRouteTitle();
  return null;
}


/**
 * Page title and description per route.
 *
 * Every route used to inherit the single title in index.html, so a browser tab, a bookmark and a
 * search result all said the same thing. This sets both from the current path.
 */
const ROUTE_META = [
  { match: /^\/$/, title: 'Dead2Deal | B2B Surplus & Dead Inventory Marketplace', description: 'Buy and sell surplus, slow-moving and dead B2B inventory across India, with GST invoicing and escrow-backed orders.' },
  { match: /^\/marketplace/, title: 'Marketplace | Dead2Deal', description: 'Browse live industrial surplus listings by category, condition, location and price.' },
  { match: /^\/how-it-works/, title: 'How it works | Dead2Deal', description: 'How Dead2Deal turns dead stock into deals: list, negotiate, order and settle.' },
  { match: /^\/about/, title: 'About | Dead2Deal', description: 'Who runs Dead2Deal and how the platform handles money, GST and disputes.' },
  { match: /^\/contact/, title: 'Contact | Dead2Deal', description: 'Reach the Dead2Deal team about listings, orders or verification.' },
  { match: /^\/faq/, title: 'FAQ | Dead2Deal', description: 'Answers on pricing, GST, freight, payouts, returns and disputes.' },
  { match: /^\/resources/, title: 'Resources | Dead2Deal', description: 'Guides for sellers clearing surplus and buyers sourcing it.' },
  { match: /^\/signup/, title: 'Create an account | Dead2Deal', description: 'Open a buyer or seller account on Dead2Deal.' },
  { match: /^\/login/, title: 'Sign in | Dead2Deal', description: 'Sign in to manage inventory, offers and orders.' },
  { match: /^\/orders/, title: 'Orders | Dead2Deal', description: 'Your orders, payments and delivery status.' },
  { match: /^\/offers/, title: 'Offers & RFQs | Dead2Deal', description: 'Your requests for quotation and the offers on them.' },
];

function RouteMeta() {
  const location = useLocation();
  useEffect(() => {
    const entry = ROUTE_META.find((row) => row.match.test(location.pathname));
    // The signed-in area has its own title map (content/pageTitles.js), and this effect runs after
    // it. Falling back to the generic site title here overwrote those pages with the same string
    // every tab, which is why /cart read "Dead2Deal | B2B Surplus & Dead Inventory Marketplace".
    if (!entry && titleForPath(location.pathname)) return;
    const title = entry?.title || 'Dead2Deal | B2B Surplus & Dead Inventory Marketplace';
    const description = entry?.description || 'India\u2019s B2B marketplace for recovering value from surplus, slow-moving and dead inventory.';
    document.title = title;
    let tag = document.querySelector('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'description');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', description);
  }, [location.pathname]);
  return null;
}

export default function App() {
  // Under GitHub Pages the app lives at /<repo>/, so the router needs the same base the
  // assets were built with; without it every route falls through to not-found.
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      {/* Keyboard users land here first: the header has a dozen links, and every page needs a way
          past them. The target is the route content, which is a <main> landmark. */}
      <a href="#main-content" className="skip-to-content">Skip to content</a>
      {/* A dead session sends the person to sign in, with the page they were on remembered. */}
      <SessionExpiryGuard />
      <CookieConsent />
      {/* Titles for the signed-in pages, resolved from the route in one place. */}
      <RouteTitle />
      {/* Shown only when no API answers behind this build, so empty screens are explained. */}
      <BackendStatusBanner />
      {/* AuthProvider wraps all routes so every component can useAuth() */}
      <AuthProvider>
        {/* Sits inside AuthProvider: it only shows for a signed-in account whose address is unconfirmed. */}
        <EmailVerificationBanner />
        <NotificationsProvider>
          <CommerceProvider>
            <React.Suspense fallback={<SlowRouteNotice />}>
              {/* A target for the skip link. The pages own their <main> landmarks, so this stays a
                  plain container: wrapping them in a second main produced duplicate landmarks. */}
              <div id="main-content" tabIndex={-1}>
              <RouteMeta />
        <Routes>
                {/* ── Public Core Pages ── */}
                <Route path="/"               element={<LandingPage />} />
                <Route path="/marketplace"    element={<MarketplacePage />} />
                <Route path="/marketplace/:id" element={<ProductDetailPage />} />
                <Route path="/sellers/:sellerId" element={<PublicSellerProfilePage />} />

                {/* ── Public Information & Help Pages ── */}
                <Route path="/how-it-works"   element={<HowItWorksPage />} />
                <Route path="/resources"      element={<ResourcesPage />} />
                <Route path="/about"          element={<AboutPage />} />
                <Route path="/contact"        element={<ContactPage />} />
                <Route path="/faq"            element={<FAQPage />} />
                <Route path="/terms"          element={<TermsPage />} />
                <Route path="/privacy"        element={<PrivacyPage />} />
                <Route path="/refund-policy"  element={<RefundPolicyPage />} />
                <Route path="/returns"        element={<PolicyPage slug="returns" />} />
                <Route path="/shipping"       element={<PolicyPage slug="shipping" />} />
                <Route path="/cookies"        element={<PolicyPage slug="cookies" />} />
                <Route path="/grievance"      element={<PolicyPage slug="grievance" />} />

                {/* ── Buyer Commerce Pages ── */}
                <Route path="/cart" element={
                  <ProtectedRoute requiredRole="buyer">
                    <CartPage />
                  </ProtectedRoute>
                } />
                <Route path="/wishlist" element={
                  <ProtectedRoute requiredRole="buyer">
                    <WishlistPage />
                  </ProtectedRoute>
                } />

                {/* ── Auth Pages ── */}
                <Route path="/login"           element={<LoginPage />} />
                <Route path="/admin-login"     element={<AdminLoginPage />} />
                {/* The address an administrator actually types. It used to fall through to the
                    404 while the real desk sign-in lived at /admin-login. */}
                <Route path="/admin/login"     element={<Navigate to="/admin-login" replace />} />
                <Route path="/signup"          element={<SignupPage />} />
                {/* /register is the address people guess and link to; it used to 404. */}
                <Route path="/register"        element={<Navigate to="/signup" replace />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password"   element={<ResetPasswordPage />} />
                <Route path="/verify-email"     element={<VerifyEmailPage />} />

                {/* ── Protected: Buyer Dashboard ── */}
                {/* The buyer portal's "Dashboard" link pointed at /dashboard, the seller
                    workspace, so a buyer was told the page was for seller accounts. */}
                <Route
                  path="/buyer-dashboard"
                  element={
                    <ProtectedRoute requiredRole="buyer">
                      <BuyerDashboardPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: Seller Dashboard ── */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute requiredRole="seller">
                      <SellerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/*"
                  element={
                    <ProtectedRoute requiredRole="seller">
                      <SellerDashboardPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: Inventory Management (Seller) ── */}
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
                <Route
                  path="/inventory/add"
                  element={
                    <ProtectedRoute requiredRole="seller">
                      <AddInventoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/inventory/edit/:id"
                  element={
                    <ProtectedRoute requiredRole="seller">
                      <AddInventoryPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: Orders & Fulfillment (Buyer / Seller Dynamic) ── */}
                <Route
                  path="/orders/:id"
                  element={
                    <ProtectedRoute>
                      <OrderDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <OrdersPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: User / Corporate Profile (Buyer / Seller Dynamic) ── */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: Seller Settings ── */}
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute requiredRole="seller">
                      <SellerSettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/settings"
                  element={
                    <ProtectedRoute requiredRole="seller">
                      <SellerSettingsPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: Offers & RFQs (Accessible by both seller and buyer) ── */}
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

                {/* ── Protected: Notifications ── */}
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Protected: Dedicated Admin Operations Portal (Admin Role Only) ── */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminOverviewPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/buyers"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminBuyersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/sellers"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminSellersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/inventory"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminInventoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/kyc"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminKYCPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/rfqs"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminRFQsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/offers"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminOffersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/orders"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminOrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/audit-logs"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminAuditLogsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/disputes"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminDisputesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/analytics"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminAnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/notifications"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminNotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminSettingsPage />
                    </ProtectedRoute>
                  }
                />

                {/* ── Fallback ── */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
              </div>
            </React.Suspense>
          </CommerceProvider>
        </NotificationsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
