import { Router } from 'express';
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
router.post('/', createOffer);
router.post('/:id/counter', counterOffer);
router.post('/:id/accept', acceptOffer);
router.post('/:id/reject', rejectOffer);

export default router;
