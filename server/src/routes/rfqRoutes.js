import { Router } from 'express';
import { idempotency } from '../middleware/idempotency.js';
import {
  createRFQ,
  getRFQs,
  getRFQById,
  acceptRFQ,
  updateRFQStatus,
} from '../controllers/rfqController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/', idempotency('POST /rfqs'), requireRole('BUYER', 'ADMIN'), createRFQ);
router.get('/', getRFQs);
router.get('/:id', getRFQById);
router.post('/:id/accept', idempotency('POST /rfqs/:id/accept'), acceptRFQ);
router.patch('/:id/status', updateRFQStatus);

export default router;
