/**
 * Dead2Deal Phase 20 Marketplace Core Backend Test Suite
 * Covers 28 verification scenarios:
 * Inventory, Public Marketplace Catalog, RFQs, Offers/Negotiations, Orders,
 * Cross-user ownership security, AI intelligence shielding, and condition terminology.
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

const BASE_URL = 'http://localhost:5000/api';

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

async function request(endpoint, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log('================================================================');
  console.log('🚀 RUNNING PHASE 20 MARKETPLACE BACKEND VERIFICATION TEST SUITE');
  console.log('================================================================\n');

  try {
    // 1. Health
    console.log('--- Test 1: API & DB Health ---');
    const health = await request('/health');
    assert(health.status === 200 && health.data.status === 'ok', 'GET /api/health is operational');

    // 2. Buyer Login
    console.log('\n--- Test 2: Buyer Login ---');
    const buyerLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'priya@buildright.in', password: 'buyer123' }),
    });
    assert(buyerLogin.status === 200, 'Buyer login succeeds');
    const buyerToken = buyerLogin.data.accessToken;
    const buyerId = buyerLogin.data.user.id;

    // 3. Seller Login
    console.log('\n--- Test 3: Seller Login ---');
    const sellerLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'raj@ksbindia.com', password: 'seller123' }),
    });
    assert(sellerLogin.status === 200, 'Seller login succeeds');
    const sellerToken = sellerLogin.data.accessToken;
    const sellerId = sellerLogin.data.user.id;

    // Login a 2nd Seller to test cross-seller ownership security
    const seller2Login = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'anand@tatasteel.com', password: 'seller123' }),
    });
    const seller2Token = seller2Login.data.accessToken;

    // Login a 2nd Buyer to test cross-buyer RFQ/Order security
    const buyer2Login = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'vikram@infraprojects.in', password: 'buyer123' }),
    });
    const buyer2Token = buyer2Login.data.accessToken;

    // 4. Admin Login Isolation
    console.log('\n--- Test 4: Admin Dedicated Portal Login ---');
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@dead2deal.com', password: 'admin123', portal: 'admin' }),
    });
    assert(adminLogin.status === 200 && adminLogin.data.user.role === 'ADMIN', 'Admin login on dedicated portal succeeds');
    const adminToken = adminLogin.data.accessToken;

    // 5. Public Products
    console.log('\n--- Test 5: Public Products API (Browse, Search, Filter, Pagination) ---');
    const publicProducts = await request('/products?page=1&limit=10');
    assert(publicProducts.status === 200, 'GET /api/products returns 200');
    assert(Array.isArray(publicProducts.data.products), 'Returns products array');
    assert(publicProducts.data.page === 1 && publicProducts.data.limit === 10, 'Supports pagination metadata');

    const searchRes = await request('/products?search=Pump');
    assert(searchRes.status === 200 && searchRes.data.products.length > 0, 'Search query filters products');

    const sampleProduct = publicProducts.data.products[0];
    const productId = sampleProduct.id;

    // 6. Product Detail
    console.log('\n--- Test 6: Public Product Detail ---');
    const prodDetail = await request(`/products/${productId}`);
    assert(prodDetail.status === 200, 'GET /api/products/:id returns 200');
    assert(prodDetail.data.product.id === productId, 'Returns correct product detail');
    assert(Boolean(prodDetail.data.product.seller), 'Includes safe seller display details');

    // 7. Seller Inventory List
    console.log('\n--- Test 7: Seller Inventory List (Own Inventory Only) ---');
    const sellerInv = await request('/inventory', {}, sellerToken);
    assert(sellerInv.status === 200, 'GET /api/inventory returns 200 for authenticated seller');
    assert(sellerInv.data.items.every((i) => i.sellerId === sellerId), 'Seller sees strictly their own inventory items');

    // 8. Seller Creates Inventory
    console.log('\n--- Test 8: Seller Creates Inventory Item ---');
    const newInventoryPayload = {
      title: 'ABB High-Torque AC Servo Motor 7.5kW',
      category: 'Electrical & Electronics',
      quantity: 8,
      unitPrice: 34500,
      moq: 1,
      condition: 'NEW_UNUSED', // Standard condition terminology only
      description: 'Factory sealed high-torque servo motor with integrated resolver.',
      warehouseLocation: 'MIDC Bhosari Bay 4',
      locationCity: 'Pune',
      locationState: 'Maharashtra',
      brand: 'ABB',
      model: 'BXT-7500',
    };
    const createInvRes = await request('/inventory', {
      method: 'POST',
      body: JSON.stringify(newInventoryPayload),
    }, sellerToken);
    assert(createInvRes.status === 201, 'POST /api/inventory creates item (201 Created)');
    assert(createInvRes.data.item.sellerId === sellerId, 'Item sellerId is automatically bound to authenticated user');
    const createdItemId = createInvRes.data.item.id;

    // 9. Seller Edits Own Inventory
    console.log('\n--- Test 9: Seller Edits Own Inventory Item ---');
    const editRes = await request(`/inventory/${createdItemId}`, {
      method: 'PUT',
      body: JSON.stringify({ unitPrice: 32000, quantity: 12 }),
    }, sellerToken);
    assert(editRes.status === 200 && editRes.data.item.unitPrice === 32000, 'Seller can edit their own item');

    // 10. Cross-Seller Ownership Protection
    console.log('\n--- Test 10: Cross-Seller Ownership Security (Seller 2 cannot edit/delete Seller 1 item) ---');
    const crossEditRes = await request(`/inventory/${createdItemId}`, {
      method: 'PUT',
      body: JSON.stringify({ unitPrice: 1000 }),
    }, seller2Token);
    assert(crossEditRes.status === 403, 'Cross-seller edit attempt blocked with HTTP 403 Forbidden');

    const crossDeleteRes = await request(`/inventory/${createdItemId}`, {
      method: 'DELETE',
    }, seller2Token);
    assert(crossDeleteRes.status === 403, 'Cross-seller delete attempt blocked with HTTP 403 Forbidden');

    // 11. Role Security (Buyer cannot access inventory management)
    console.log('\n--- Test 11: Buyer Blocked from Inventory Management ---');
    const buyerInvRes = await request('/inventory', {}, buyerToken);
    assert(buyerInvRes.status === 403, 'Buyer access to /api/inventory rejected with HTTP 403');

    // 12. Buyer Creates RFQ
    console.log('\n--- Test 12: Buyer Creates RFQ ---');
    const rfqPayload = {
      inventoryItemId: productId,
      quantity: 15,
      requestedPrice: 118000,
      message: 'Need 15 units delivered to our site in Bengaluru within 10 days.',
    };
    const createRfqRes = await request('/rfqs', {
      method: 'POST',
      body: JSON.stringify(rfqPayload),
    }, buyerToken);
    assert(createRfqRes.status === 201, 'POST /api/rfqs creates RFQ (201 Created)');
    assert(createRfqRes.data.rfq.buyerId === buyerId, 'RFQ buyerId derived from JWT');
    const rfqId = createRfqRes.data.rfq.id;

    // 13. Buyer Sees Own RFQ
    console.log('\n--- Test 13: Buyer Views Own RFQs ---');
    const buyerRfqs = await request('/rfqs', {}, buyerToken);
    assert(buyerRfqs.status === 200, 'GET /api/rfqs returns 200 for buyer');
    assert(buyerRfqs.data.rfqs.some((r) => r.id === rfqId), 'Buyer list includes created RFQ');

    // 14. Seller Sees Relevant RFQ
    console.log('\n--- Test 14: Seller Views Relevant RFQs ---');
    const sellerRfqs = await request('/rfqs', {}, sellerToken);
    assert(sellerRfqs.status === 200, 'GET /api/rfqs returns 200 for seller');
    assert(sellerRfqs.data.rfqs.some((r) => r.id === rfqId), 'Seller list includes incoming RFQ for their item');

    // 15. Seller Creates Offer
    console.log('\n--- Test 15: Seller Responds with Price Offer ---');
    const offerPayload = {
      rfqId,
      amount: 121000,
      quantity: 15,
      message: 'We can offer ₹1,21,000/unit with verified factory crating.',
    };
    const createOfferRes = await request('/offers', {
      method: 'POST',
      body: JSON.stringify(offerPayload),
    }, sellerToken);
    assert(createOfferRes.status === 201, 'POST /api/offers creates offer (201 Created)');
    const offerId = createOfferRes.data.offer.id;

    // 16. Buyer Sees Offer
    console.log('\n--- Test 16: Buyer Views Received Offer ---');
    const buyerOffers = await request('/offers', {}, buyerToken);
    assert(buyerOffers.status === 200, 'GET /api/offers returns 200 for buyer');
    assert(buyerOffers.data.offers.some((o) => o.id === offerId), 'Buyer sees offer on their RFQ');

    // 17. Counter Offer
    console.log('\n--- Test 17: Negotiation Step (Buyer Counter-Offer) ---');
    const counterRes = await request(`/offers/${offerId}/counter`, {
      method: 'POST',
      body: JSON.stringify({ price: 119500, quantity: 15, message: 'Can meet at ₹1,19,500.' }),
    }, buyerToken);
    assert(counterRes.status === 200, 'POST /api/offers/:id/counter records counter-offer');
    assert(counterRes.data.offer.amount === 119500, 'Offer price updated to counter price');
    assert(counterRes.data.offer.status === 'COUNTER_OFFER', 'Status transitioned to COUNTER_OFFER');

    // 18. Accept Offer
    console.log('\n--- Test 18: Accept Offer ---');
    const acceptRes = await request(`/offers/${offerId}/accept`, {
      method: 'POST',
    }, sellerToken);
    assert(acceptRes.status === 200, 'POST /api/offers/:id/accept transitions offer to ACCEPTED');
    assert(acceptRes.data.offer.status === 'ACCEPTED', 'Offer status confirmed ACCEPTED');

    // 19. Reject Offer Flow (Separate test offer)
    console.log('\n--- Test 19: Reject Offer Flow ---');
    const tempOfferRes = await request('/offers', {
      method: 'POST',
      body: JSON.stringify({ rfqId, amount: 999999, quantity: 1, message: 'Unreasonable price' }),
    }, sellerToken);
    const tempOfferId = tempOfferRes.data.offer.id;
    const rejectRes = await request(`/offers/${tempOfferId}/reject`, {
      method: 'POST',
    }, buyerToken);
    assert(rejectRes.status === 200 && rejectRes.data.offer.status === 'REJECTED', 'Offer rejection transitions to REJECTED');

    // 20. Create Order from Accepted Offer
    console.log('\n--- Test 20: Order Placement from Accepted Deal ---');
    const orderPayload = {
      offerId,
      rfqId,
      inventoryItemId: 'inv-item-1',
      quantity: 15,
      totalAmount: 15 * 119500,
      shippingAddress: 'Plot 42, Electronics City Phase 1, Bengaluru, Karnataka 560100',
    };
    const orderRes = await request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload),
    }, buyerToken);
    assert(orderRes.status === 201, 'POST /api/orders creates order (201 Created)');
    assert(orderRes.data.order.status === 'PROCESSING', 'Initial order status is PROCESSING');
    assert(orderRes.data.order.escrowStatus === 'ESCROW_SECURED', 'Escrow status secured');
    const orderId = orderRes.data.order.id;

    // 21. Buyer Sees Own Order
    console.log('\n--- Test 21: Buyer Views Orders ---');
    const buyerOrders = await request('/orders', {}, buyerToken);
    assert(buyerOrders.status === 200 && buyerOrders.data.orders.some((o) => o.id === orderId), 'Buyer sees placed order');

    // 22. Seller Sees Customer Order
    console.log('\n--- Test 22: Seller Views Customer Orders & Updates Fulfillment ---');
    const sellerOrders = await request('/orders', {}, sellerToken);
    assert(sellerOrders.status === 200 && sellerOrders.data.orders.some((o) => o.id === orderId), 'Seller sees customer order');

    const updateShipRes = await request(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'IN_TRANSIT',
        carrier: 'BlueDart Industrial Freight',
        trackingNumber: 'BD-8841-IND',
        fulfillmentStatus: 'Dispatched from Pune Hub',
      }),
    }, sellerToken);
    assert(updateShipRes.status === 200, 'Seller updates shipping and carrier details');
    assert(updateShipRes.data.order.status === 'IN_TRANSIT', 'Order status is IN_TRANSIT');

    // 23. Cross-User Access Blocked (Buyer 2 cannot view Buyer 1 order or RFQ)
    console.log('\n--- Test 23: Cross-User Security (Buyer 2 cannot view Buyer 1 RFQ or Order) ---');
    const crossRfqView = await request(`/rfqs/${rfqId}`, {}, buyer2Token);
    assert(crossRfqView.status === 403, 'Cross-buyer RFQ access rejected with HTTP 403');

    const crossOrderView = await request(`/orders/${orderId}`, {}, buyer2Token);
    assert(crossOrderView.status === 403, 'Cross-buyer Order access rejected with HTTP 403');

    // 24. Invalid Input Rejected
    console.log('\n--- Test 24: Zod Schema Validation Rejection ---');
    const badInvRes = await request('/inventory', {
      method: 'POST',
      body: JSON.stringify({ title: 'X' }), // missing category, price, quantity
    }, sellerToken);
    assert(badInvRes.status === 400, 'Incomplete/malformed input returns 400 Bad Request');

    // 25. Unauthorized Request Rejected
    console.log('\n--- Test 25: Missing Token Authorization Rejection ---');
    const noTokenRes = await request('/orders');
    assert(noTokenRes.status === 401, 'Request without Bearer token returns 401 Unauthorized');

    // 26. AI Leakage Check
    console.log('\n--- Test 26: Buyer AI Leakage Check (Zero Seller Intelligence in Public Products) ---');
    const publicCat = await request('/products?limit=50');
    const publicText = JSON.stringify(publicCat.data);
    const hasIntelligenceField =
      publicText.includes('"intelligence"') ||
      publicText.includes('"deadStockRisk"') ||
      publicText.includes('"recoveryOpportunity"') ||
      publicText.includes('"recoveryStrategy"');
    assert(!hasIntelligenceField, 'Public products API contains ZERO seller intelligence fields');

    // 27. Condition Terminology Audit
    console.log('\n--- Test 27: Strict Condition Terminology Audit ---');
    const schemaContent = readFileSync(resolve('./server/prisma/schema.prisma'), 'utf-8');
    const hasLetterGradesInSchema =
      /GRADE_A|GRADE_B|GRADE_C|GRADE_D/i.test(schemaContent) ||
      /Grade A|Grade B|Grade C|Grade D/i.test(schemaContent);
    assert(!hasLetterGradesInSchema, 'Zero letter-grade (Grade A/B/C/D) occurrences in schema.prisma');

    // 28. Status Cleanup (Delete test item)
    console.log('\n--- Test 28: Inventory Item Cleanup ---');
    const delRes = await request(`/inventory/${createdItemId}`, { method: 'DELETE' }, sellerToken);
    assert(delRes.status === 200, 'Seller can delete/archive test inventory item');

    console.log('\n================================================================');
    console.log(`🏁 PHASE 20 TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');
  } catch (err) {
    console.error('💥 Test suite runtime error:', err);
    failed++;
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
