import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getNotifications,
  markNotificationAsRead,
  markNotificationAsUnread,
  markAllNotificationsAsRead,
} from '../controllers/notificationController.js';

const router = Router();

router.get('/', requireAuth, getNotifications);
router.patch('/read-all', requireAuth, markAllNotificationsAsRead);
router.patch('/:id/read', requireAuth, markNotificationAsRead);
router.patch('/:id/unread', requireAuth, markNotificationAsUnread);

export default router;
