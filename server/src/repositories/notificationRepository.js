import { db } from '../config/db.js';

export const notificationRepository = {
  async findByUserId(userId) {
    return await db.notification.findMany({
      where: { userId },
    });
  },

  async create(data) {
    return await db.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        readAt: data.readAt || null,
        isRead: data.isRead || false,
      },
    });
  },

  async markAsRead(id) {
    return await db.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  },

  async markAsUnread(id) {
    return await db.notification.update({
      where: { id },
      data: { isRead: false, readAt: null },
    });
  },

  async markAllAsRead(userId) {
    return await db.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  },

  async findManyAdmin({ skip = 0, limit = 20 } = {}) {
    const [items, total] = await Promise.all([
      db.notification.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      db.notification.count(),
    ]);
    return { items, total };
  },
};

export default notificationRepository;
