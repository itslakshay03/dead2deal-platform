import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createReview, getSellerReviews, getOrderReviewState } from '../controllers/reviewController.js';

const router = express.Router();

router.post('/', requireAuth, createReview);
router.get('/seller/:sellerId', getSellerReviews);
router.get('/order/:orderId', requireAuth, getOrderReviewState);

export default router;
