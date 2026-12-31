import { Router } from 'express';
import { paymentController } from '../controllers/paymentController.js';
import { moneyWriteLimiter } from '../middleware/rateLimiters.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { idempotency } from '../middleware/idempotency.js';

const router = Router();

// The gateway calls this. No session, no CSRF - the signature is the authentication and
// the service refuses anything it cannot verify.
router.post('/webhook', paymentController.webhook);

router.use(requireAuth);

router.get('/config', paymentController.config);
router.get('/', paymentController.list);
router.get('/payouts', paymentController.payoutLedger);
router.post('/intent', moneyWriteLimiter, idempotency('POST /payments/intent'), paymentController.createIntent);
router.post('/reconcile', requireRole('ADMIN'), paymentController.reconcile);
router.get('/:id', paymentController.getOne);
router.post('/:id/release', moneyWriteLimiter, idempotency('POST /payments/:id/release'), requireRole('BUYER', 'ADMIN'), paymentController.release);
router.post('/:id/refund', moneyWriteLimiter, idempotency('POST /payments/:id/refund'), requireRole('ADMIN'), paymentController.refund);
// Test mode only; returns 404 in live mode.
// Test mode only (the controller 404s in live mode). The buyer on the order can finish the
// checkout here, which is what makes the flow demonstrable without a live gateway account; an
// admin can do it too. The callback is signed and verified exactly like the gateway's.
router.post('/:id/simulate', moneyWriteLimiter, requireRole('BUYER', 'ADMIN'), paymentController.simulate);

export default router;
