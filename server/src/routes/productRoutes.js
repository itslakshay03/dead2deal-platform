import { Router } from 'express';
import { getPublicProducts, getPublicProductById } from '../controllers/productController.js';

const router = Router();

// Public marketplace routes (no authentication required to browse or view details)
router.get('/', getPublicProducts);
router.get('/:id', getPublicProductById);

export default router;
