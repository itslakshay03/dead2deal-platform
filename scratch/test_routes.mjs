const routes = [
  '/',
  '/how-it-works',
  '/resources',
  '/about',
  '/contact',
  '/faq',
  '/terms',
  '/privacy',
  '/cart',
  '/wishlist',
  '/marketplace',
  '/marketplace/prod_001',
  '/offers/rfq/new/prod_001',
  '/offers',
  '/orders',
  '/notifications',
  '/profile',
  '/settings',
  '/login',
  '/admin-login',
  '/signup',
  '/dashboard',
  '/admin',
  '/admin/users',
  '/admin/buyers',
  '/admin/sellers',
  '/admin/inventory',
  '/admin/rfqs',
  '/admin/offers',
  '/admin/orders',
  '/admin/notifications',
  '/admin/audit-logs',
  '/admin/settings'
];

async function checkRoutes() {
  let allPassed = true;
  for (const r of routes) {
    try {
      const res = await fetch(`http://localhost:5173${r}`);
      if (res.status === 200) {
        console.log(`[PASS] ${r} -> 200 OK`);
      } else {
        console.log(`[FAIL] ${r} -> Status ${res.status}`);
        allPassed = false;
      }
    } catch (err) {
      console.log(`[ERROR] ${r} -> ${err.message}`);
      allPassed = false;
    }
  }
  if (allPassed) {
    console.log(`\nAll routes loaded successfully: ALL ${routes.length} ROUTES VERIFIED WITH 200 OK!`);
  } else {
    process.exit(1);
  }
}

checkRoutes();
