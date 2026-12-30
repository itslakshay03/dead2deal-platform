import { Router } from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { idempotency } from '../middleware/idempotency.js';

const router = Router();

router.use(requireAuth);

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.post('/', idempotency('POST /orders'), createOrder);
router.patch('/:id/status', updateOrderStatus);

export default router;
