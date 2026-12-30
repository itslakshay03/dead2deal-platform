import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import statsRoutes from './statsRoutes.js';
import sellerRoutes from './sellerRoutes.js';
import authRoutes from './authRoutes.js';
import inventoryRoutes from './inventoryRoutes.js';
import productRoutes from './productRoutes.js';
import rfqRoutes from './rfqRoutes.js';
import offerRoutes from './offerRoutes.js';
import orderRoutes from './orderRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import disputeRoutes from './disputeRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import adminRoutes from './adminRoutes.js';
import commerceRoutes from './commerceRoutes.js';
import assetRoutes from './assetRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import companyRoutes from './companyRoutes.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

// Health Check
router.use('/health', healthRoutes);

// Public platform numbers (landing page)
router.use('/stats', statsRoutes);

// Auth Endpoints
router.use('/auth', authRoutes);

// Cloud Assets & Document Endpoints (Phase 24)
router.use('/assets', assetRoutes);

// Marketplace Core Endpoints (Phase 20 & 21)
router.use('/inventory', inventoryRoutes);
router.use('/products', productRoutes);
router.use('/rfqs', rfqRoutes);
router.use('/offers', offerRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);
router.use('/disputes', disputeRoutes);
router.use('/notifications', notificationRoutes);
router.use('/commerce', commerceRoutes);

// Payments, refunds and the seller payout ledger (Phase 4)
router.use('/payments', paymentRoutes);

// Company profile and GSTIN verification (Phase 5)
router.use('/company', companyRoutes);

// Admin Operations Center (Phase 23)
router.use('/seller', sellerRoutes);

// Admin Operations Center (Phase 23)
router.use('/admin', adminRoutes);

// Protected Verification Endpoints (Role-Based Access Testing)
router.get('/protected/seller', requireAuth, requireRole('SELLER'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authorized: Seller access granted.',
    user: req.user,
  });
});

router.get('/protected/buyer', requireAuth, requireRole('BUYER'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authorized: Buyer access granted.',
    user: req.user,
  });
});

router.get('/protected/admin', requireAuth, requireRole('ADMIN'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authorized: Admin platform operations access granted.',
    user: req.user,
  });
});

export default router;
