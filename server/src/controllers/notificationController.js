import { notificationRepository } from '../repositories/notificationRepository.js';

export async function getNotifications(req, res, next) {
  try {
    const notifications = await notificationRepository.findByUserId(req.user.id);
    res.status(200).json({
      success: true,
      notifications,
      total: notifications.length,
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationAsRead(req, res, next) {
  try {
    const { id } = req.params;
    const updated = await notificationRepository.markAsRead(id);
    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      notification: updated,
    });
  } catch (err) {
    next(err);
  }
}
