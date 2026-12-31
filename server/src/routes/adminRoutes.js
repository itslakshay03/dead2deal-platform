import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

// Platform management operations require authenticated ADMIN role
router.use(requireAuth);
router.use(requireRole('ADMIN'));

// ── Dashboard ────────────────────────────────────────────────────────
router.get('/dashboard', adminController.getDashboard);

// ── Analytics and settings ───────────────────────────────────────────
router.get('/analytics', adminController.getAnalytics);
router.get('/settings', adminController.getSettings);
router.put('/settings/goods-gst-rates', adminController.updateGoodsGstRates);

// ── GSTIN verification queue ─────────────────────────────────────────
router.get('/verifications', adminController.getVerificationQueue);
router.post('/verifications/:id/review', adminController.reviewVerification);

// ── User Management ──────────────────────────────────────────────────
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);

// ── Buyer Management ─────────────────────────────────────────────────
router.get('/buyers', adminController.getBuyers);

// ── Seller Management ────────────────────────────────────────────────
router.get('/sellers', adminController.getSellers);
router.get('/sellers/:id', adminController.getSeller);
router.patch('/sellers/:id/status', adminController.updateSellerStatus);

// ── Inventory Moderation ─────────────────────────────────────────────
router.get('/inventory', adminController.getInventory);
router.get('/inventory/:id', adminController.getInventoryItem);
router.patch('/inventory/:id/status', adminController.updateInventoryStatus);

// ── RFQ Operations ───────────────────────────────────────────────────
router.get('/rfqs', adminController.getRFQs);
router.get('/rfqs/:id', adminController.getRFQ);

// ── Offer Operations ─────────────────────────────────────────────────
router.get('/offers', adminController.getOffers);
router.get('/offers/:id', adminController.getOffer);

// ── Order Operations ─────────────────────────────────────────────────
router.get('/orders', adminController.getOrders);
router.get('/orders/:id', adminController.getOrder);
router.patch('/orders/:id/status', adminController.updateOrderStatus);

// ── Notifications ────────────────────────────────────────────────────
router.get('/notifications', adminController.getNotifications);

// ── Audit Logs ───────────────────────────────────────────────────────
router.get('/audit-logs', adminController.getAuditLogs);

export default router;
