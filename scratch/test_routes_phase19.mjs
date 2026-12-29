/**
 * Phase 19 Full Route Smoke Verification Script
 */

const FRONTEND_URL = 'http://localhost:5173';

const ROUTES = [
  // Public
  '/',
  '/marketplace',
  '/marketplace/prod_001',
  '/how-it-works',
  '/resources',
  '/about',
  '/contact',
  '/faq',
  '/terms',
  '/privacy',

  // Auth
  '/login',
  '/signup',
  '/forgot-password',
  '/admin-login',

  // Buyer
  '/cart',
  '/wishlist',
  '/demand',
  '/orders',
  '/offers',
  '/profile',
  '/notifications',

  // Seller
  '/dashboard',
  '/inventory',
  '/inventory/new',
  '/inventory/edit/inv_001',
  '/analytics',
  '/buyer-matching',
  '/settings',

  // Admin
  '/admin',
  '/admin/users',
  '/admin/inventory',
  '/admin/kyc',
  '/admin/rfqs',
  '/admin/orders',
  '/admin/disputes',
  '/admin/analytics',
  '/admin/settings',
  '/admin/notifications',
];

async function verifyRoutes() {
  console.log('Testing frontend routes on', FRONTEND_URL);
  let ok = 0;
  let fail = 0;

  for (const route of ROUTES) {
    try {
      const res = await fetch(`${FRONTEND_URL}${route}`);
      if (res.status === 200) {
        ok++;
      } else {
        console.error(`Route ${route} returned status ${res.status}`);
        fail++;
      }
    } catch (err) {
      console.error(`Route ${route} failed:`, err.message);
      fail++;
    }
  }

  console.log(`Routes verified: ${ok} OK, ${fail} FAILED (Total: ${ROUTES.length})`);
  if (fail > 0) process.exit(1);
}

verifyRoutes();
