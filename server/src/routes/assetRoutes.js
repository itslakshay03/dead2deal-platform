import { Router } from 'express';
import { assetController } from '../controllers/assetController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  multerProductImages,
  validateProductImagesSignature,
  handleUploadErrors,
} from '../middleware/uploadMiddleware.js';

const router = Router();

/**
 * POST /api/assets/products/upload
 * Requires authentication and SELLER or ADMIN role.
 * Parses multipart form with up to 5 image files under field 'images'.
 */
router.post(
  '/products/upload',
  requireAuth,
  requireRole('SELLER', 'ADMIN'),
  multerProductImages.array('images', 5),
  validateProductImagesSignature,
  handleUploadErrors,
  assetController.uploadProductImages
);

export default router;

