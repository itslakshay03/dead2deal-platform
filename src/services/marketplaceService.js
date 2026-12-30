import { apiClient } from './apiClient.js';

/**
 * The public marketplace shows real listings and nothing else.
 *
 * The page used to filter a local demo catalogue of 16 invented lots, complete with prices,
 * MOQs and seller names. A visitor could not tell those from real inventory, and real listings
 * never appeared. Products now come from /products; when the API cannot answer the page says so
 * instead of falling back to the demo data.
 */
const CONDITION_LABELS = {
  NEW_UNUSED: 'New / Unused',
  OPEN_BOX: 'Open Box',
  USED: 'Used',
  REFURBISHED: 'Refurbished',
};

export function toCardProduct(product) {
  if (!product) return null;
  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  return {
    ...product,
    title: product.title || product.productName || 'Untitled listing',
    pricePerUnit: Number(product.pricePerUnit ?? product.unitPrice ?? 0),
    condition: CONDITION_LABELS[product.condition] || product.condition || 'Used',
    subcategory: product.subcategory || '',
    location: product.location || { display: product.locationCity || 'India' },
    sellerId: product.seller?.id || product.sellerId,
    seller: product.seller,
    status: 'LIVE',
    listedOn: product.listedAt,
    images,
    featured: Boolean(product.featured),
    evidenceFiles: product.evidenceFiles || {},
  };
}

export async function fetchMarketplaceProducts(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query.set(key, String(value));
  }
  const qs = query.toString();
  const res = await apiClient.get(`/products${qs ? `?${qs}` : ''}`);
  const list = res?.products || res?.items || [];
  return {
    products: list.map(toCardProduct).filter(Boolean),
    total: res?.total ?? list.length,
    page: res?.page ?? 1,
    totalPages: res?.totalPages ?? 1,
  };
}

/** Filters mirror the ones the page has always offered, applied to whatever list it is given. */
export function applyFilters(list, filters = {}) {
  let result = [...list];

  if (filters.search && filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    result = result.filter((p) =>
      [p.title, p.category, p.subcategory, p.brand, p.location?.display]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }
  if (filters.categories?.length) {
    result = result.filter((p) => filters.categories.includes(p.category));
  }
  if (filters.location && filters.location !== 'All India') {
    const place = filters.location.toLowerCase().split(',')[0];
    result = result.filter((p) => String(p.location?.display || '').toLowerCase().includes(place));
  }
  if (filters.conditions?.length) {
    result = result.filter((p) => filters.conditions.includes(p.condition));
  }
  if (filters.minPrice !== '' && filters.minPrice !== undefined) {
    result = result.filter((p) => p.pricePerUnit >= Number(filters.minPrice));
  }
  if (filters.maxPrice !== '' && filters.maxPrice !== undefined) {
    result = result.filter((p) => p.pricePerUnit <= Number(filters.maxPrice));
  }
  if (filters.minQty !== '' && filters.minQty !== undefined) {
    result = result.filter((p) => p.quantity >= Number(filters.minQty));
  }
  if (filters.maxQty !== '' && filters.maxQty !== undefined) {
    result = result.filter((p) => p.quantity <= Number(filters.maxQty));
  }
  if (filters.verifiedOnly) {
    result = result.filter((p) => Boolean(p.seller?.isVerified));
  }
  return result;
}

/**
 * One seller's public profile: who they are, whether the platform has verified them, what they
 * have live right now, and how they have handled orders so far. Nothing here is invented; when
 * the API has no answer the page says so.
 */
export async function fetchSellerProfile(sellerId) {
  const res = await apiClient.get(`/products/seller/${encodeURIComponent(sellerId)}`);
  const products = (res?.products || []).map(toCardProduct).filter(Boolean);
  return {
    seller: res?.seller || null,
    record: res?.record || { activeListings: products.length, ordersTotal: 0, ordersCompleted: 0, completionRate: null },
    products,
  };
}

/** A seller's reviews, as recorded against completed orders. */
export async function fetchSellerReviews(sellerId) {
  const res = await apiClient.get(`/reviews/seller/${encodeURIComponent(sellerId)}`);
  return { summary: res?.summary || { count: 0, average: null }, reviews: res?.reviews || [] };
}
