import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  raiseDispute, listDisputes, getDispute, reviewDispute, resolveDispute,
} from '../controllers/disputeController.js';

const router = Router();

router.post('/', requireAuth, raiseDispute);
router.get('/', requireAuth, listDisputes);
router.get('/:id', requireAuth, getDispute);
router.patch('/:id/review', requireAuth, requireRole('ADMIN'), reviewDispute);
router.patch('/:id/resolve', requireAuth, requireRole('ADMIN'), resolveDispute);

export default router;
