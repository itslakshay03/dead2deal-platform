import { notificationRepository } from '../repositories/notificationRepository.js';

export async function getNotifications(req, res, next) {
  try {
    // A feed has no natural end, so it is paginated and capped: an account with thousands of
    // notifications must not be able to ask for all of them in one request.
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const { notifications, total } = await notificationRepository.findByUserId(req.user.id, {
      skip: (page - 1) * limit,
      limit,
    });
    res.status(200).json({
      success: true,
      notifications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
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
