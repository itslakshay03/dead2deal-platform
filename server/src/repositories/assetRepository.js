import { db } from '../config/db.js';

export const assetRepository = {
  /**
   * Create an asset metadata record
   */
  async create(data) {
    return await db.asset.create({
      data: {
        originalName: data.originalName,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        publicId: data.publicId,
        secureUrl: data.secureUrl,
        assetType: data.assetType || 'PRODUCT_IMAGE',
        accessLevel: data.accessLevel || 'PUBLIC',
        uploaderId: data.uploaderId,
        companyId: data.companyId || null,
        inventoryItemId: data.inventoryItemId || null,
      },
    });
  },

  /**
   * Find asset by ID
   */
  async findById(id) {
    return await db.asset.findUnique({
      where: { id },
    });
  },

  /**
   * Find asset by Cloudinary publicId
   */
  async findByPublicId(publicId) {
    return await db.asset.findUnique({
      where: { publicId },
    });
  },

  /**
   * Find assets by uploader ID
   */
  async findByUploader(uploaderId, options = {}) {
    const { assetType, skip, take } = options;
    const where = { uploaderId };
    if (assetType) where.assetType = assetType;

    return await db.asset.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    });
  },

  /**
   * Find assets attached to an inventory item
   */
  async findByInventoryItem(inventoryItemId) {
    return await db.asset.findMany({
      where: { inventoryItemId },
      orderBy: { createdAt: 'asc' },
    });
  },

  /**
   * Delete an asset metadata record by ID
   */
  async deleteById(id) {
    return await db.asset.delete({
      where: { id },
    });
  },

  /**
   * Delete multiple asset metadata records by IDs
   */
  async deleteManyByIds(ids) {
    if (!ids || ids.length === 0) return { count: 0 };
    return await db.asset.deleteMany({
      where: {
        id: { in: ids },
      },
    });
  },
};

export default assetRepository;

