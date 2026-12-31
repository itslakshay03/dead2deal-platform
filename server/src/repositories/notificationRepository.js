import { db } from '../config/db.js';

export const notificationRepository = {
  async findByUserId(userId, { skip = 0, limit = 50 } = {}) {
    const [notifications, total] = await Promise.all([
      db.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.notification.count({ where: { userId } }),
    ]);
    return { notifications, total };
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

  /**
   * Scoped to the owner. A notification id is guessable enough that an unscoped update lets
   * anyone mark anyone else's notification read, and the 404 below is what a caller sees when
   * the row is not theirs: the same answer as a row that does not exist.
   */
  async markAsRead(id, userId) {
    const result = await db.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
    if (result.count === 0) return null;
    return db.notification.findFirst({ where: { id, userId } });
  },

  async markAsUnread(id, userId) {
    const result = await db.notification.updateMany({
      where: { id, userId },
      data: { isRead: false, readAt: null },
    });
    if (result.count === 0) return null;
    return db.notification.findFirst({ where: { id, userId } });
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
