import { Router } from 'express';
import { getSellerDashboard } from '../controllers/sellerDashboardController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole('SELLER', 'ADMIN'));

router.get('/dashboard', getSellerDashboard);

export default router;
