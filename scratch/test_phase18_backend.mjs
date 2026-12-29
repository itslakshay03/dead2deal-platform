/**
 * Dead2Deal Phase 18 Backend & Authentication Verification Test Suite
 * Tests all 23 backend requirements using real HTTP requests.
 */

import http from 'http';
import app from '../server/src/app.js';

const TEST_PORT = 5005;
const BASE_URL = `http://localhost:${TEST_PORT}`;

let server;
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

async function runTests() {
  console.log('====================================================');
  console.log('🚀 RUNNING PHASE 18 BACKEND VERIFICATION TEST SUITE');
  console.log('====================================================\n');

  // Start temporary test server
  await new Promise((resolve) => {
    server = app.listen(TEST_PORT, () => {
      console.log(`🧪 Test server listening on ${BASE_URL}\n`);
      resolve();
    });
  });

  try {
    // 1. GET /api/health
    console.log('--- Test 1: Health Check Endpoint ---');
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200, 'GET /api/health returns 200 OK');
    assert(healthData.status === 'ok' && healthData.database, 'Health payload includes status ok and database provider');

    // 2. GET / (root API index)
    console.log('\n--- Test 2: Root API Index ---');
    const rootRes = await fetch(`${BASE_URL}/`);
    const rootData = await rootRes.json();
    assert(rootRes.status === 200 && rootData.status === 'online', 'GET / returns 200 with online status');

    // 3. POST /api/auth/register (New Buyer)
    console.log('\n--- Test 3: Public Buyer Registration ---');
    const buyerEmail = `testbuyer_${Date.now()}@example.com`;
    const regBuyerRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        password: 'password123',
        name: 'Test Buyer User',
        phone: '+91 99999 11111',
        role: 'BUYER',
      }),
    });
    const regBuyerData = await regBuyerRes.json();
    assert(regBuyerRes.status === 201, 'Buyer registration returns 201 Created');
    assert(regBuyerData.user && regBuyerData.user.role === 'BUYER', 'Registered user role is BUYER');
    assert(Boolean(regBuyerData.accessToken && regBuyerData.refreshToken), 'Registration returns accessToken and refreshToken');

    // 4. POST /api/auth/register (New Seller with Company)
    console.log('\n--- Test 4: Public Seller Registration with Company ---');
    const sellerEmail = `testseller_${Date.now()}@example.com`;
    const regSellerRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: sellerEmail,
        password: 'sellerSecurePassword123',
        name: 'Test Seller User',
        role: 'SELLER',
        companyName: 'Apex Machinery & Spares',
        companyGst: '27AABCA1234F1Z5',
        companyCity: 'Nashik',
        companyState: 'Maharashtra',
      }),
    });
    const regSellerData = await regSellerRes.json();
    assert(regSellerRes.status === 201, 'Seller registration returns 201 Created');
    assert(regSellerData.user.company && regSellerData.user.company.name === 'Apex Machinery & Spares', 'Company created and linked');

    // 5. POST /api/auth/register (Duplicate Email)
    console.log('\n--- Test 5: Duplicate Email Rejection ---');
    const dupRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        password: 'password123',
        name: 'Another User',
        role: 'BUYER',
      }),
    });
    assert(dupRes.status === 409, 'Duplicate registration returns 409 Conflict');

    // 6. POST /api/auth/register (Blocked ADMIN registration)
    console.log('\n--- Test 6: ADMIN Role Registration Prohibition ---');
    const adminRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `hacker_${Date.now()}@exploit.com`,
        password: 'password123',
        name: 'Fake Admin',
        role: 'ADMIN',
      }),
    });
    assert(adminRegRes.status === 400 || adminRegRes.status === 403, 'Public registration attempting ADMIN role is rejected');

    // 7. POST /api/auth/register (Invalid Email Format)
    console.log('\n--- Test 7: Invalid Email Validation ---');
    const invalidEmailRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'not-an-email',
        password: 'password123',
        name: 'Invalid Email User',
        role: 'BUYER',
      }),
    });
    assert(invalidEmailRes.status === 400, 'Invalid email returns 400 Bad Request');

    // 8. POST /api/auth/register (Short Password)
    console.log('\n--- Test 8: Short Password Validation ---');
    const shortPassRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `valid_${Date.now()}@example.com`,
        password: '123',
        name: 'Short Pass User',
        role: 'BUYER',
      }),
    });
    assert(shortPassRes.status === 400, 'Password < 6 characters returns 400 Bad Request');

    // 9. POST /api/auth/login (SELLER login)
    console.log('\n--- Test 9: Seed Seller Login ---');
    const sellerLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'raj@ksbindia.com',
        password: 'seller123',
      }),
    });
    const sellerLoginData = await sellerLoginRes.json();
    assert(sellerLoginRes.status === 200, 'Seller login returns 200 OK');
    assert(sellerLoginData.user.role === 'SELLER', 'Seller login returns user with role SELLER');
    const sellerAccessToken = sellerLoginData.accessToken;
    const sellerRefreshToken = sellerLoginData.refreshToken;

    // 10. POST /api/auth/login (BUYER login)
    console.log('\n--- Test 10: Seed Buyer Login ---');
    const buyerLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'priya@buildright.in',
        password: 'buyer123',
      }),
    });
    const buyerLoginData = await buyerLoginRes.json();
    assert(buyerLoginRes.status === 200, 'Buyer login returns 200 OK');
    assert(buyerLoginData.user.role === 'BUYER', 'Buyer login returns user with role BUYER');
    const buyerAccessToken = buyerLoginData.accessToken;

    // 11. POST /api/auth/login (Invalid Password)
    console.log('\n--- Test 11: Invalid Password Rejection ---');
    const badPassRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'raj@ksbindia.com',
        password: 'wrongPassword123!',
      }),
    });
    assert(badPassRes.status === 401, 'Invalid password returns 401 Unauthorized');

    // 12. POST /api/auth/login (Unknown Email)
    console.log('\n--- Test 12: Unknown User Rejection ---');
    const unknownUserRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nonexistent_account_987@dead2deal.com',
        password: 'anyPassword123',
      }),
    });
    assert(unknownUserRes.status === 401, 'Nonexistent account returns 401 Unauthorized');

    // 13. POST /api/auth/login (Admin attempting regular login portal)
    console.log('\n--- Test 13: Admin Blocked on Regular Login Portal (Phase 17 Enforcement) ---');
    const adminOnNormalPortalRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@dead2deal.com',
        password: 'admin123',
      }),
    });
    assert(adminOnNormalPortalRes.status === 403, 'Admin attempting regular login returns 403 Forbidden with redirect instruction');

    // 14. POST /api/auth/login (Admin on Dedicated Admin Portal)
    console.log('\n--- Test 14: Admin Login on Dedicated Admin Portal ---');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@dead2deal.com',
        password: 'admin123',
        portal: 'admin',
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    assert(adminLoginRes.status === 200, 'Admin login with portal: admin returns 200 OK');
    assert(adminLoginData.user.role === 'ADMIN', 'Admin user role is ADMIN');
    const adminAccessToken = adminLoginData.accessToken;

    // 15. POST /api/auth/login (Non-admin attempting Admin Portal)
    console.log('\n--- Test 15: Non-admin Blocked on Admin Portal ---');
    const buyerOnAdminPortalRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'priya@buildright.in',
        password: 'buyer123',
        portal: 'admin',
      }),
    });
    assert(buyerOnAdminPortalRes.status === 403, 'Buyer attempting Admin Portal login returns 403 Forbidden');

    // 16. GET /api/auth/me (Missing Token)
    console.log('\n--- Test 16: Protected Endpoint Missing Token ---');
    const meNoTokenRes = await fetch(`${BASE_URL}/api/auth/me`);
    assert(meNoTokenRes.status === 401, 'GET /api/auth/me without token returns 401 Unauthorized');

    // 17. GET /api/auth/me (Invalid Token)
    console.log('\n--- Test 17: Protected Endpoint Invalid Token ---');
    const meBadTokenRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: 'Bearer thisIsAnInvalidToken.xyz.123' },
    });
    assert(meBadTokenRes.status === 401, 'GET /api/auth/me with invalid token returns 401 Unauthorized');

    // 18. GET /api/auth/me (Valid Token)
    console.log('\n--- Test 18: Authenticated Profile Fetch ---');
    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${sellerAccessToken}` },
    });
    const meData = await meRes.json();
    assert(meRes.status === 200, 'GET /api/auth/me with valid token returns 200 OK');
    assert(
      meData.user.email === 'raj@ksbindia.com' &&
        !Object.hasOwn(meData.user, 'password') &&
        !Object.hasOwn(meData.user, 'passwordHash'),
      'User profile returned and credential fields excluded'
    );

    // 19. POST /api/auth/refresh (Valid Refresh Token)
    console.log('\n--- Test 19: Token Refresh Flow ---');
    const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: sellerRefreshToken }),
    });
    const refreshData = await refreshRes.json();
    assert(refreshRes.status === 200, 'POST /api/auth/refresh returns 200 OK');
    assert(Boolean(refreshData.accessToken), 'New access token successfully issued');

    // 20. POST /api/auth/refresh (Invalid Refresh Token)
    console.log('\n--- Test 20: Invalid Refresh Token Rejection ---');
    const badRefreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: 'invalid.refresh.token.here' }),
    });
    assert(badRefreshRes.status === 401, 'Invalid refresh token returns 401 Unauthorized');

    // 21. Role-based Middleware: /api/protected/seller
    console.log('\n--- Test 21: Role Middleware (Seller Route) ---');
    const sellerAccessRes = await fetch(`${BASE_URL}/api/protected/seller`, {
      headers: { Authorization: `Bearer ${sellerAccessToken}` },
    });
    assert(sellerAccessRes.status === 200, 'Seller can access /api/protected/seller (200 OK)');

    const buyerAccessSellerRes = await fetch(`${BASE_URL}/api/protected/seller`, {
      headers: { Authorization: `Bearer ${buyerAccessToken}` },
    });
    assert(buyerAccessSellerRes.status === 403, 'Buyer is blocked from /api/protected/seller (403 Forbidden)');

    // 22. Role-based Middleware: /api/protected/admin
    console.log('\n--- Test 22: Role Middleware (Admin Route) ---');
    const adminAccessRes = await fetch(`${BASE_URL}/api/protected/admin`, {
      headers: { Authorization: `Bearer ${adminAccessToken}` },
    });
    assert(adminAccessRes.status === 200, 'Admin can access /api/protected/admin (200 OK)');

    const sellerAccessAdminRes = await fetch(`${BASE_URL}/api/protected/admin`, {
      headers: { Authorization: `Bearer ${sellerAccessToken}` },
    });
    assert(sellerAccessAdminRes.status === 403, 'Seller is blocked from /api/protected/admin (403 Forbidden)');

    // 23. POST /api/auth/logout (Revocation)
    console.log('\n--- Test 23: Logout and Session Invalidation ---');
    const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: sellerRefreshToken }),
    });
    assert(logoutRes.status === 200, 'POST /api/auth/logout returns 200 OK');

    const reuseRefreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: sellerRefreshToken }),
    });
    assert(reuseRefreshRes.status === 401, 'Revoked refresh token can no longer be used (returns 401)');

    console.log('\n====================================================');
    console.log(`🏁 TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================\n');
  } catch (err) {
    console.error('💥 Test suite runtime error:', err);
    failed++;
  } finally {
    if (server) {
      server.close();
    }
    if (failed > 0) {
      process.exit(1);
    }
  }
}

runTests();
