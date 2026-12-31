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
    const updated = await notificationRepository.markAsRead(id, req.user.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      notification: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationAsUnread(req, res, next) {
  try {
    const updated = await notificationRepository.markAsUnread(req.params.id, req.user.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.status(200).json({ success: true, message: 'Notification marked as unread.', notification: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsAsRead(req, res, next) {
  try {
    const result = await notificationRepository.markAllAsRead(req.user.id);
    res.status(200).json({ success: true, message: 'All notifications marked as read.', updated: result.count });
  } catch (err) {
    next(err);
  }
}
