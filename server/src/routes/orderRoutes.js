import { Router } from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  cancelOrder,
  downloadInvoice,
  setBuyerGstin,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { idempotency } from '../middleware/idempotency.js';

const router = Router();

router.use(requireAuth);

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.post('/', idempotency('POST /orders'), createOrder);
router.patch('/:id/status', updateOrderStatus);
router.post('/:id/cancel', idempotency('POST /orders/:id/cancel'), cancelOrder);
router.get('/:id/invoice', downloadInvoice);
router.patch('/:id/buyer-gstin', setBuyerGstin);

export default router;
