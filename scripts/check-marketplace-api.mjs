// Batch 1: the marketplace query and the public seller storefront, against a live API.
const BASE = process.env.API_URL || 'http://127.0.0.1:5144/api';
const get = async (path) => {
  const r = await fetch(BASE + path);
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const show = (name, ok, detail) => console.log(`${ok ? 'PASS' : 'FAIL'} | ${name} | ${detail}`);

const all = await get('/products?limit=5');
show('first page', all.status === 200 && all.body.products.length <= 5,
  `${all.status}, ${all.body.products?.length} products of ${all.body.total}`);

const page2 = await get('/products?limit=5&page=2');
const ids1 = (all.body.products || []).map((p) => p.id);
const ids2 = (page2.body.products || []).map((p) => p.id);
show('pagination does not repeat rows', page2.status === 200 && ids2.every((id) => !ids1.includes(id)),
  `page 2 ids ${ids2.slice(0, 3).join(',')}`);

const sorted = await get('/products?limit=10&sort=price-asc');
const prices = (sorted.body.products || []).map((p) => Number(p.unitPrice));
show('sort price ascending', prices.every((v, i) => i === 0 || prices[i - 1] <= v), prices.join(','));

const priceRange = await get('/products?limit=20&minPrice=500&maxPrice=1000');
const inRange = (priceRange.body.products || []).every((p) => Number(p.unitPrice) >= 500 && Number(p.unitPrice) <= 1000);
show('price range filter', priceRange.status === 200 && inRange, `${priceRange.body.products?.length} products in 500-1000`);

const byCondition = await get('/products?limit=20&condition=USED');
show('condition filter', byCondition.status === 200 && (byCondition.body.products || []).every((p) => p.condition === 'USED'),
  `${byCondition.body.products?.length} used`);

const search = await get('/products?limit=10&search=pump');
show('keyword search', search.status === 200 && (search.body.products || []).every((p) => /pump/i.test(`${p.title} ${p.productName} ${p.description}`)),
  `${search.body.products?.length} matches`);

const one = (all.body.products || [])[0];
if (one?.sellerId) {
  const store = await get(`/products/seller/${one.sellerId}`);
  show('seller storefront', store.status === 200 && store.body.seller && Array.isArray(store.body.products),
    `${store.status}, ${store.body.record?.activeListings} live listings, verified ${store.body.seller?.isVerified}, completed ${store.body.record?.ordersCompleted}/${store.body.record?.ordersTotal}`);
} else {
  show('seller storefront', false, 'no product to take a seller from');
}
