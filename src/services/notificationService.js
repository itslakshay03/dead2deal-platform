import { apiClient } from './apiClient.js';

export async function getNotifications() {
  const res = await apiClient.get('/notifications');
  return res.notifications || [];
}

export async function markNotificationRead(id) {
  return await apiClient.patch(`/notifications/${id}/read`, {});
}

export async function markNotificationUnread(id) {
  return await apiClient.patch(`/notifications/${id}/unread`, {});
}

export async function markAllNotificationsRead() {
  return await apiClient.patch('/notifications/read-all', {});
}

export default { getNotifications, markNotificationRead, markNotificationUnread, markAllNotificationsRead };
