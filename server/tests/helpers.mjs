import app from '../src/app.js';
import { setGoodsGstRates } from '../src/services/platformSettings.js';
import { LISTING_CATEGORIES } from '../src/constants/categories.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to run tests against a production environment.');
}

export async function startTestServer() {
  // Goods GST is the client's per-category rate and the order path refuses without one, so the
  // test database is configured the way the desk configures it. 18% is the rate the CI
  // environment has always used; a test that needs another rate sets it itself.
  await setGoodsGstRates(Object.fromEntries(LISTING_CATEGORIES.map((c) => [c, 18]))).catch(() => null);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${port}/api`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function makeApi(baseUrl) {
  return async function api(method, path, { body, token, origin } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    if (origin) headers.Origin = origin;

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const text = await response.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { raw: text };
    }
    return { status: response.status, body: payload, headers: response.headers };
  };
}

export const uniqueEmail = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;

/**
 * Registers a seller with one inventory listing and a buyer, and returns everything a
 * test needs to place orders.
 */
export async function seedParties(api, { quantity = 5, unitPrice = 1000 } = {}) {
  const sellerEmail = uniqueEmail('seller');
  const buyerEmail = uniqueEmail('buyer');

  const seller = await api('POST', '/auth/register', {
    body: { email: sellerEmail, password: 'SellerPass123!', name: 'Seller One', role: 'SELLER' },
  });
  const buyer = await api('POST', '/auth/register', {
    body: { email: buyerEmail, password: 'BuyerPass123!', name: 'Buyer One', role: 'BUYER' },
  });

  if (seller.status !== 201 || buyer.status !== 201) {
    throw new Error(`Could not register test parties: seller=${seller.status} buyer=${buyer.status} ${JSON.stringify(seller.body)}`);
  }

  const inventory = await api('POST', '/inventory', {
    token: seller.body.accessToken,
    body: {
      title: 'Test centrifugal pump',
      category: 'Industrial Machinery',
      quantity,
      unitPrice,
      condition: 'USED',
    },
  });

  if (inventory.status !== 201) {
    throw new Error(`Could not create inventory: ${inventory.status} ${JSON.stringify(inventory.body)}`);
  }

  return {
    sellerToken: seller.body.accessToken,
    sellerId: seller.body.user.id,
    buyerToken: buyer.body.accessToken,
    buyerId: buyer.body.user.id,
    buyerEmail,
    itemId: inventory.body.item.id,
  };
}
