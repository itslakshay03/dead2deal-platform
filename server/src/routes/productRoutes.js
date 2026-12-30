import { Router } from 'express';
import { getPublicProducts, getPublicProductById, getPublicSellerProfile } from '../controllers/productController.js';

const router = Router();

// Public marketplace routes (no authentication required to browse or view details)
router.get('/', getPublicProducts);
router.get('/seller/:sellerId', getPublicSellerProfile);
router.get('/:id', getPublicProductById);

export default router;
