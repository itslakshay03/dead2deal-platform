import { reviewRepository } from '../repositories/reviewRepository.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { db } from '../config/db.js';

/**
 * Sanitizes an inventory item into a safe public marketplace product.
 * Strips all internal seller intelligence, profit margins, and dead-stock risks.
 */
export function toPublicProduct(item) {
  if (!item) return null;

  let parsedImages = [];
  try {
    if (typeof item.images === 'string') {
      parsedImages = JSON.parse(item.images);
    } else if (Array.isArray(item.images)) {
      parsedImages = item.images;
    }
  } catch {
    parsedImages = [];
  }

  // Safe seller display (no emails, phones, or bank info)
  const sellerInfo = item.seller
    ? {
        id: item.seller.id,
        name: item.seller.company?.companyName || item.seller.name || 'Verified Industrial Seller',
        city: item.seller.company?.city || item.locationCity || 'India',
        // A missing company record is not a verification. Never claim one we cannot show.
        isVerified: Boolean(item.seller.company?.isVerified),
      }
    : {
        id: item.sellerId,
        name: 'Seller',
        city: item.locationCity || 'India',
        isVerified: false,
      };

  return {
    id: item.id,
    title: item.title || item.productName,
    productName: item.productName || item.title,
    category: item.category,
    description: item.description || '',
    quantity: item.quantity,
    unit: item.unit || 'Units',
    unitPrice: Number(item.unitPrice),
    pricePerUnit: Number(item.unitPrice),
    originalPrice: Number(item.originalPrice || item.unitPrice),
    moq: item.moq || 1,
    condition: item.condition,
    locationCity: item.locationCity || 'India',
    locationState: item.locationState || '',
    warehouseLocation: item.locationCity ? `${item.locationCity}, ${item.locationState || ''}`.trim() : 'India',
    brand: item.brand || '',
    model: item.model || '',
    images: parsedImages,
    status: item.status,
    sellerId: item.sellerId,
    seller: sellerInfo,
    location: {
      city: item.locationCity || '',
      state: item.locationState || '',
      display: [item.locationCity, item.locationState].filter(Boolean).join(', ') || 'India',
    },
    listedAt: item.listedAt || item.createdAt,
  };
}

export async function getPublicProducts(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const num = (value) => {
      if (value === undefined || value === '' || value === null) return undefined;
      const n = Number(value);
      return Number.isFinite(n) ? n : undefined;
    };

    const { items, total } = await inventoryRepository.findMarketplaceProducts({
      category: req.query.category && req.query.category !== 'All' ? req.query.category : undefined,
      condition: req.query.condition || undefined,
      location: req.query.location && req.query.location !== 'All India' ? req.query.location : undefined,
      search: req.query.search || undefined,
      sort: req.query.sort || undefined,
      minPrice: num(req.query.minPrice),
      maxPrice: num(req.query.maxPrice),
      minQuantity: num(req.query.minQuantity),
      maxQuantity: num(req.query.maxQuantity),
      sellerId: req.query.sellerId || undefined,
      skip,
      limit,
    });

    const publicProducts = items.map(toPublicProduct);
    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      products: publicProducts,
      items: publicProducts, // alias for standard consumer
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProductById(req, res, next) {
  try {
    const { id } = req.params;
    const item = await inventoryRepository.findById(id, { includeSeller: true });

    if (!item || item.status !== 'ACTIVE') {
      return res.status(404).json({
        success: false,
        message: 'Product listing not found or is no longer active.',
      });
    }

    const publicProduct = toPublicProduct(item);

    res.status(200).json({
      success: true,
      product: publicProduct,
    });
  } catch (err) {
    next(err);
  }
}


/**
 * The public storefront for one seller: who they are, whether the platform has verified them,
 * what they have listed, and what their record on the platform actually is. Nothing here is
 * estimated: an empty record shows as an empty record.
 */
export async function getPublicSellerProfile(req, res, next) {
  try {
    const { sellerId } = req.params;
    const seller = await db.user.findUnique({
      where: { id: sellerId },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        company: {
          select: {
            companyName: true,
            city: true,
            state: true,
            isVerified: true,
            gstinStatus: true,
          },
        },
      },
    });

    if (!seller || seller.status === 'SUSPENDED') {
      return res.status(404).json({ success: false, message: 'Seller not found.' });
    }

    const { items, total } = await inventoryRepository.findMarketplaceProducts({
      sellerId,
      sort: 'newest',
      skip: 0,
      limit: 24,
    });

    const reviews = await reviewRepository.summaryForSubject(sellerId).catch(() => ({ count: 0, average: null }));

    const [ordersCompleted, ordersTotal] = await Promise.all([
      db.order.count({ where: { sellerId, status: { in: ['DELIVERED', 'COMPLETED'] } } }),
      db.order.count({ where: { sellerId } }),
    ]);

    res.status(200).json({
      success: true,
      seller: {
        id: seller.id,
        name: seller.company?.companyName || seller.name,
        city: seller.company?.city || null,
        state: seller.company?.state || null,
        isVerified: Boolean(seller.company?.isVerified),
        verificationStatus: seller.company?.gstinStatus || 'NOT_SUBMITTED',
        memberSince: seller.createdAt,
      },
      record: {
        activeListings: total,
        ordersTotal,
        ordersCompleted,
        // Stated as a count, not a rate: with no orders there is no record to describe.
        completionRate: ordersTotal > 0 ? Math.round((ordersCompleted / ordersTotal) * 100) : null,
        // Null, not 0: a seller nobody has reviewed yet has no rating, not a bad one.
        rating: reviews.count > 0 ? { average: reviews.average, count: reviews.count } : null,
      },
      products: items.map(toPublicProduct),
    });
  } catch (err) {
    next(err);
  }
}
