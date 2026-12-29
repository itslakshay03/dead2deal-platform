/**
 * Dead2Deal Phase 19 Frontend <-> Backend Integration Test Suite
 * Validates apiClient, authService, token lifecycle, and role separation
 * against the live backend API.
 */

// Simple in-memory localStorage polyfill for Node.js test environment
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) || null,
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function runIntegrationTests() {
  console.log('===========================================================');
  console.log('🚀 RUNNING PHASE 19 FRONTEND ↔ BACKEND INTEGRATION TESTS');
  console.log('===========================================================\n');

  // Dynamic import of services after localStorage polyfill
  const { apiClient } = await import('../src/services/apiClient.js');
  const {
    loginWithEmail,
    loginAdmin,
    registerUser,
    getCurrentUser,
    logout,
    getStoredSession,
  } = await import('../src/services/authService.js');

  try {
    // 1. Backend Health Check
    console.log('--- Test 1: API Health Check ---');
    const health = await apiClient.checkHealth();
    assert(health.status === 'ok', 'apiClient.checkHealth() connects to live backend');
    assert(Boolean(health.database), 'Health response confirms database layer status');

    // 2. Buyer Login Flow
    console.log('\n--- Test 2: Real Buyer Login ---');
    const buyerResult = await loginWithEmail('priya@buildright.in', 'buyer123');
    assert(buyerResult.success === true, 'Buyer login succeeds');
    assert(buyerResult.user.role === 'buyer', 'Buyer role is normalized to lowercase "buyer" for UI compatibility');
    assert(buyerResult.user.rawRole === 'BUYER', 'rawRole is preserved as "BUYER"');
    assert(buyerResult.user.company === 'BuildRight Construction & Engineering', 'Buyer company name is populated');
    assert(Boolean(buyerResult.user.initials && buyerResult.user.avatarColor), 'Avatar initials and color generated');
    assert(Boolean(apiClient.getAccessToken()), 'Access token stored securely in localStorage');
    assert(Boolean(apiClient.getRefreshToken()), 'Refresh token stored securely in localStorage');

    // 3. Session Verification (GET /api/auth/me)
    console.log('\n--- Test 3: Session Rehydration via GET /api/auth/me ---');
    const meUser = await getCurrentUser();
    assert(Boolean(meUser), 'getCurrentUser() rehydrates user from backend');
    assert(meUser.email === 'priya@buildright.in', 'Rehydrated user email matches');
    assert(meUser.role === 'buyer', 'Rehydrated role matches');
    assert(Boolean(getStoredSession()), 'getStoredSession() returns sanitized cached session');

    // 4. Token Refresh Flow
    console.log('\n--- Test 4: Access Token Refresh ---');
    const oldAccessToken = apiClient.getAccessToken();
    // Wait 1.1s so JWT second-precision iat advances
    await new Promise((r) => setTimeout(r, 1100));
    const refreshRes = await apiClient.refreshToken();
    assert(Boolean(refreshRes.accessToken), 'apiClient.refreshToken() issues a fresh access token');
    assert(apiClient.getAccessToken() === refreshRes.accessToken, 'Stored access token matches refreshed token');
    assert(apiClient.getAccessToken() !== oldAccessToken, 'Stored access token timestamp is advanced and updated');

    // 5. Seller Login Flow & Protected Role Access
    console.log('\n--- Test 5: Real Seller Login & Role-Protected Endpoints ---');
    const sellerResult = await loginWithEmail('raj@ksbindia.com', 'seller123');
    assert(sellerResult.success === true, 'Seller login succeeds');
    assert(sellerResult.user.role === 'seller', 'Seller role is normalized to "seller"');

    // Seller accesses seller-protected endpoint
    const sellerAccess = await apiClient.get('/protected/seller');
    assert(sellerAccess.success === true, 'Seller can access /api/protected/seller');

    // Seller blocked from buyer-protected endpoint
    let sellerBlockedFromBuyer = false;
    try {
      await apiClient.get('/protected/buyer');
    } catch (err) {
      sellerBlockedFromBuyer = (err.status === 403);
    }
    assert(sellerBlockedFromBuyer, 'Seller is blocked from /api/protected/buyer with HTTP 403');

    // 6. Admin Isolation Rules (Phase 17 Enforcement)
    console.log('\n--- Test 6: Admin Portal Isolation & Security Enforcement ---');
    // Admin blocked on regular login portal
    const adminOnRegular = await loginWithEmail('admin@dead2deal.com', 'admin123', 'user');
    assert(adminOnRegular.success === false, 'Admin login blocked on regular user portal');
    assert(adminOnRegular.status === 403, 'Admin login rejection returns HTTP 403');
    assert(adminOnRegular.error.includes('Admin Portal'), 'Helpful redirect instruction provided');

    // Non-admin blocked on dedicated admin login
    const buyerOnAdmin = await loginAdmin('priya@buildright.in', 'buyer123');
    assert(buyerOnAdmin.success === false, 'Buyer blocked from logging into Admin Portal');
    assert(buyerOnAdmin.status === 403, 'Non-admin rejection returns HTTP 403');

    // Admin allowed on dedicated admin login
    const adminResult = await loginAdmin('admin@dead2deal.com', 'admin123');
    assert(adminResult.success === true, 'Admin login succeeds on dedicated Admin Portal');
    assert(adminResult.user.role === 'admin', 'Admin role normalized to "admin"');

    // Admin accesses admin-protected endpoint
    const adminAccess = await apiClient.get('/protected/admin');
    assert(adminAccess.success === true, 'Admin can access /api/protected/admin');

    // 7. Invalid Credentials Handling
    console.log('\n--- Test 7: Invalid Credentials & Errors ---');
    const wrongPass = await loginWithEmail('raj@ksbindia.com', 'wrongpassword999');
    assert(wrongPass.success === false, 'Wrong password rejected');
    assert(wrongPass.error === 'Invalid email or password.', 'Friendly error message displayed for bad credentials');

    const nonExistent = await loginWithEmail('noone@nonexistent999.com', 'password123');
    assert(nonExistent.success === false, 'Non-existent account rejected');

    // 8. Public Registration Integration
    console.log('\n--- Test 8: Public Registration Flow ---');
    const newBuyerEmail = `newbuyer_${Date.now()}@integration.com`;
    const regResult = await registerUser({
      name: 'Integration Test Buyer',
      company: 'Integration Logistics Ltd',
      email: newBuyerEmail,
      phone: '+91 98765 00000',
      password: 'securePassword123!',
      role: 'buyer',
      location: 'Pune, MH',
    });
    assert(regResult.success === true, 'Public buyer registration succeeds via real backend API');
    assert(regResult.user.role === 'buyer', 'Registered user role is buyer');
    assert(regResult.user.email === newBuyerEmail, 'Registered user email matches');

    // 9. Logout & Session Termination
    console.log('\n--- Test 9: Logout & Token Revocation ---');
    await logout();
    assert(apiClient.getAccessToken() === null, 'Access token removed on logout');
    assert(apiClient.getRefreshToken() === null, 'Refresh token removed on logout');
    assert(getStoredSession() === null, 'Stored session removed on logout');

    const afterLogoutUser = await getCurrentUser();
    assert(afterLogoutUser === null, 'getCurrentUser() returns null after logout');

    console.log('\n===========================================================');
    console.log(`🏁 INTEGRATION TESTS COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('===========================================================\n');
  } catch (err) {
    console.error('💥 Integration test suite failure:', err);
    failed++;
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runIntegrationTests();
