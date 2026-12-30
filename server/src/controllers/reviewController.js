import { orderRepository } from '../repositories/orderRepository.js';
import { reviewRepository } from '../repositories/reviewRepository.js';
import { db } from '../config/db.js';

/**
 * A review is only possible after a completed order, one per side per order, and always signed.
 * The rules are enforced here, not in the page, so a direct API call cannot get round them.
 */
export async function createReview(req, res, next) {
  try {
    const { orderId, rating, comment } = req.body || {};
    const score = Number(rating);

    if (!orderId) return res.status(400).json({ success: false, message: 'orderId is required.' });
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      return res.status(400).json({ success: false, message: 'rating must be a whole number from 1 to 5.' });
    }

    const order = await orderRepository.findById(orderId, { includeRelations: false });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    const isBuyer = order.buyerId === req.user.id;
    const isSeller = order.sellerId === req.user.id;
    if (!isBuyer && !isSeller) {
      return res.status(403).json({ success: false, message: 'Only the buyer and the seller on this order can review it.' });
    }

    if (order.status !== 'COMPLETED') {
      return res.status(409).json({
        success: false,
        message: 'This order is not completed yet, so it cannot be reviewed.',
      });
    }

    const side = isBuyer ? 'BUYER' : 'SELLER';
    const existing = await reviewRepository.findByOrderAndSide(orderId, side);
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this order.' });
    }

    const review = await reviewRepository.create({
      orderId,
      authorId: req.user.id,
      subjectId: isBuyer ? order.sellerId : order.buyerId,
      side,
      rating: score,
      comment: typeof comment === 'string' && comment.trim() ? comment.trim().slice(0, 2000) : null,
    });

    res.status(201).json({ success: true, message: 'Review recorded.', review });
  } catch (err) {
    next(err);
  }
}

export async function getSellerReviews(req, res, next) {
  try {
    const { sellerId } = req.params;
    const [reviews, summary] = await Promise.all([
      reviewRepository.listForSubject(sellerId),
      reviewRepository.summaryForSubject(sellerId),
    ]);
    res.status(200).json({ success: true, summary, reviews });
  } catch (err) {
    next(err);
  }
}

export async function getOrderReviewState(req, res, next) {
  try {
    const { orderId } = req.params;
    const order = await orderRepository.findById(orderId, { includeRelations: false });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.buyerId !== req.user.id && order.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }
    const side = order.buyerId === req.user.id ? 'BUYER' : 'SELLER';
    const mine = await reviewRepository.findByOrderAndSide(orderId, side);
    const theirs = await reviewRepository.findByOrderAndSide(orderId, side === 'BUYER' ? 'SELLER' : 'BUYER');
    res.status(200).json({
      success: true,
      canReview: order.status === 'COMPLETED' && !mine,
      orderStatus: order.status,
      myReview: mine,
      theirReview: theirs,
    });
  } catch (err) {
    next(err);
  }
}
