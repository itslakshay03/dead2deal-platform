import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { idempotency } from '../middleware/idempotency.js';
import {
  raiseDispute, listDisputes, getDispute, reviewDispute, resolveDispute, addDisputeNote,
} from '../controllers/disputeController.js';

const router = Router();

router.post('/', requireAuth, idempotency('POST /disputes'), raiseDispute);
router.get('/', requireAuth, listDisputes);
router.get('/:id', requireAuth, getDispute);
router.post('/:id/notes', requireAuth, requireRole('ADMIN'), addDisputeNote);
router.patch('/:id/review', requireAuth, requireRole('ADMIN'), reviewDispute);
router.patch('/:id/resolve', requireAuth, requireRole('ADMIN'), resolveDispute);

export default router;
