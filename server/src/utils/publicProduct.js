/**
 * The public shape of a listing, in one place.
 *
 * Anything a buyer can reach must go through this: the raw row carries the seller's floor price,
 * their profit intelligence, internal sku and warehouse notes, none of which belong on a page a
 * buyer reads.
 */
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

