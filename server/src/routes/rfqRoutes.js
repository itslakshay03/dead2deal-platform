import { Router } from 'express';
import {
  createRFQ,
  getRFQs,
  getRFQById,
  updateRFQStatus,
} from '../controllers/rfqController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireRole('BUYER', 'ADMIN'), createRFQ);
router.get('/', getRFQs);
router.get('/:id', getRFQById);
router.patch('/:id/status', updateRFQStatus);

export default router;
