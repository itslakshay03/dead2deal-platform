import { Router } from 'express';
import { idempotency } from '../middleware/idempotency.js';
import {
  getOffers,
  getOfferById,
  createOffer,
  counterOffer,
  acceptOffer,
  rejectOffer,
} from '../controllers/offerController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', getOffers);
router.get('/:id', getOfferById);
router.post('/', idempotency('POST /offers'), createOffer);
router.post('/:id/counter', idempotency('POST /offers/:id/counter'), counterOffer);
router.post('/:id/accept', idempotency('POST /offers/:id/accept'), acceptOffer);
router.post('/:id/reject', rejectOffer);

export default router;
