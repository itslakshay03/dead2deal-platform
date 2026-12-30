import { Router } from 'express';
import { idempotency } from '../middleware/idempotency.js';
import {
  getSellerInventory,
  getInventoryItemById,
  createInventoryItem,
  updateInventoryItem,
  updateInventoryStatus,
  deleteInventoryItem,
  getInventoryIntelligence,
} from '../controllers/inventoryController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

// Seller inventory management requires authenticated SELLER or ADMIN
router.use(requireAuth);
router.use(requireRole('SELLER', 'ADMIN'));

router.get('/', getSellerInventory);
router.get('/:id/intelligence', getInventoryIntelligence);
router.get('/:id', getInventoryItemById);
router.post('/', idempotency('POST /inventory'), createInventoryItem);
router.put('/:id', updateInventoryItem);
router.patch('/:id/status', updateInventoryStatus);
router.delete('/:id', deleteInventoryItem);

export default router;
