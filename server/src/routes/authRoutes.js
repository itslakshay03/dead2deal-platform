import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateMe,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  getEmailVerificationState,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authLimiter, passwordResetLimiter, accountLoginGuard } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, accountLoginGuard, login);
router.post('/forgot-password', passwordResetLimiter, forgotPassword);
router.post('/reset-password', passwordResetLimiter, resetPassword);

// Email verification: the link from signup, resending it, and the state the banner reads.
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', requireAuth, resendVerificationEmail);
router.get('/email-verification', requireAuth, getEmailVerificationState);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateMe);
router.post('/refresh', refreshToken);

export default router;
