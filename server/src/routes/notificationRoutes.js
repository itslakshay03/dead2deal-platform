import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getNotifications, markNotificationAsRead } from '../controllers/notificationController.js';

const router = Router();

router.get('/', requireAuth, getNotifications);
router.patch('/:id/read', requireAuth, markNotificationAsRead);

export default router;
