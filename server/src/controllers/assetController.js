import { assetRepository } from '../repositories/assetRepository.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { cloudinaryUploader } from '../utils/cloudinaryUploader.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

export const assetController = {
  /**
   * POST /api/assets/products/upload
   * Upload up to 5 product images to Cloudinary and persist Asset records.
   */
  async uploadProductImages(req, res, next) {
    const uploadedCloudinaryAssets = [];
    const createdAssetRecordIds = [];

    try {
      // 1. Validate files exist before doing anything else
      const files = req.files;
      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          code: 'NO_FILES_PROVIDED',
          message: 'No image files provided for upload.',
        });
      }

      // 2. Optional inventory item verification & ownership check
      const { inventoryItemId } = req.body;
      let targetInventoryItem = null;

      if (inventoryItemId) {
        targetInventoryItem = await inventoryRepository.findById(inventoryItemId);
        if (!targetInventoryItem) {
          return res.status(404).json({
            success: false,
            code: 'INVENTORY_NOT_FOUND',
            message: `Inventory item with ID "${inventoryItemId}" not found.`,
          });
        }

        // Check ownership: seller must own the inventory item, or user is ADMIN
        if (req.user.role !== 'ADMIN' && targetInventoryItem.sellerId !== req.user.id) {
          return res.status(403).json({
            success: false,
            code: 'FORBIDDEN_OWNERSHIP',
            message: 'Forbidden. You do not own this inventory item.',
          });
        }
      }

      // 3. Check Cloudinary configuration before cloud operations
      if (!isCloudinaryConfigured()) {
        return res.status(503).json({
          success: false,
          code: 'STORAGE_NOT_CONFIGURED',
          message: 'Cloud storage is not configured. Missing required Cloudinary credentials.',
        });
      }

      // 4. Upload all files sequentially to Cloudinary with rollback tracking
      for (const file of files) {
        const uploadResult = await cloudinaryUploader.uploadBufferToCloudinary(file.buffer, {
          folder: 'dead2deal/products',
          resource_type: 'image',
          tags: ['product_image', `uploader_${req.user.id}`],
        });

        uploadedCloudinaryAssets.push({
          publicId: uploadResult.public_id,
          secureUrl: uploadResult.secure_url,
          originalName: file.originalname,
          mimeType: file.verifiedMime || file.mimetype,
          sizeBytes: file.size,
        });
      }

      // 5. Persist Asset records in database
      const savedAssets = [];
      try {
        for (const uploaded of uploadedCloudinaryAssets) {
          const assetRecord = await assetRepository.create({
            originalName: uploaded.originalName,
            mimeType: uploaded.mimeType,
            sizeBytes: uploaded.sizeBytes,
            publicId: uploaded.publicId,
            secureUrl: uploaded.secureUrl,
            assetType: 'PRODUCT_IMAGE',
            accessLevel: 'PUBLIC',
            uploaderId: req.user.id,
            companyId: req.user.companyId || null,
            inventoryItemId: inventoryItemId || null,
          });

          createdAssetRecordIds.push(assetRecord.id);
          savedAssets.push(assetRecord);
        }

        // 6. If attached to an inventory item, append URLs to its images array without overwriting
        if (targetInventoryItem) {
          const currentImages = Array.isArray(targetInventoryItem.images)
            ? [...targetInventoryItem.images]
            : typeof targetInventoryItem.images === 'string'
              ? [targetInventoryItem.images]
              : [];

          const newUrls = savedAssets.map((a) => a.secureUrl);
          const updatedImages = [...currentImages, ...newUrls];

          await inventoryRepository.update(targetInventoryItem.id, {
            images: updatedImages,
          });
        }
      } catch (dbError) {
        // Rollback created database records if any
        if (createdAssetRecordIds.length > 0) {
          await assetRepository.deleteManyByIds(createdAssetRecordIds).catch(() => {});
        }
        throw dbError; // Caught by outer catch to clean up Cloudinary assets
      }

      // 7. Successful Response (Format strictly sanitized, no secrets/buffers)
      return res.status(201).json({
        success: true,
        message: `Successfully uploaded and saved ${savedAssets.length} product image(s).`,
        uploadedAssets: savedAssets.map((asset) => ({
          id: asset.id,
          originalName: asset.originalName,
          secureUrl: asset.secureUrl,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          inventoryItemId: asset.inventoryItemId,
        })),
      });
    } catch (err) {
      // 8. Rollback uploaded Cloudinary assets to prevent orphaned cloud files
      if (uploadedCloudinaryAssets.length > 0) {
        for (const asset of uploadedCloudinaryAssets) {
          try {
            await cloudinaryUploader.deleteFromCloudinary(asset.publicId, 'image');
          } catch (cleanupErr) {
            console.error(`⚠️ Cloudinary rollback failed for ${asset.publicId}:`, cleanupErr.message);
          }
        }
      }

      next(err);
    }
  },
};

export default assetController;
