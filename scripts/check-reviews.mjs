const API = process.env.API_URL || 'http://127.0.0.1:5157/api';
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};
const login = async (email, password) => {
  const r = await call('POST', '/auth/login', { body: { email, password } });
  const t = r.body?.accessToken || r.body?.tokens?.accessToken || r.body?.data?.accessToken;
  if (!t) throw new Error(`login failed ${email}: ${r.status}`);
  return t;
};

const seller = await login('rajesh@ksbsurplus.in', 'seller123');
const buyer = await login('priya@buildright.in', 'buyer123');

const list = await call('GET', '/products?limit=20&sort=price-asc');
const target = (list.body.products || []).find((p) => p.seller?.id === 'seed-seller-ksb' && p.quantity > 2);
const placed = await call('POST', '/orders', { token: buyer, body: { inventoryItemId: target.id, quantity: 1, shippingAddress: 'Plot 14, Sector 62, Noida' } });
const orderId = placed.body?.order?.id;
console.log(`order: ${orderId} status ${placed.body?.order?.status}`);

const early = await call('POST', '/reviews', { token: buyer, body: { orderId, rating: 5, comment: 'Too early' } });
console.log(`review before completion: ${early.status} ${early.body?.message}`);

for (const s of ['IN_TRANSIT', 'DELIVERED']) await call('PATCH', `/orders/${orderId}/status`, { token: seller, body: { status: s } });
await call('PATCH', `/orders/${orderId}/status`, { token: buyer, body: { status: 'COMPLETED' } });

const anonymous = await call('POST', '/reviews', { body: { orderId, rating: 4 } });
console.log(`review without a login: ${anonymous.status} ${anonymous.body?.message}`);

const badRating = await call('POST', '/reviews', { token: buyer, body: { orderId, rating: 9 } });
console.log(`rating 9: ${badRating.status} ${badRating.body?.message}`);

const buyerReview = await call('POST', '/reviews', { token: buyer, body: { orderId, rating: 4, comment: 'Packed well, arrived a day late.' } });
console.log(`buyer review: ${buyerReview.status} side=${buyerReview.body?.review?.side} rating=${buyerReview.body?.review?.rating}`);

const dupe = await call('POST', '/reviews', { token: buyer, body: { orderId, rating: 5 } });
console.log(`buyer reviews twice: ${dupe.status} ${dupe.body?.message}`);

const sellerReview = await call('POST', '/reviews', { token: seller, body: { orderId, rating: 5, comment: 'Clear instructions, fast payment.' } });
console.log(`seller review on the same order: ${sellerReview.status} side=${sellerReview.body?.review?.side}`);

const state = await call('GET', `/reviews/order/${orderId}`, { token: buyer });
console.log(`state: canReview=${state.body?.canReview} mine=${Boolean(state.body?.myReview)} theirs=${Boolean(state.body?.theirReview)}`);

const publicReviews = await call('GET', '/reviews/seller/seed-seller-ksb');
console.log(`public seller reviews: ${publicReviews.body?.reviews?.length} summary=${JSON.stringify(publicReviews.body?.summary)}`);

const profile = await call('GET', '/products/seller/seed-seller-ksb');
console.log(`storefront record: ${JSON.stringify(profile.body?.record)}`);

const untouched = await call('GET', '/reviews/seller/seed-seller-ganga');
console.log(`seller with no reviews: ${untouched.body?.reviews?.length} summary=${JSON.stringify(untouched.body?.summary)}`);
