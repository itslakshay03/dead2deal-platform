import { db } from '../config/db.js';

export const auditLogRepository = {
  async create({ adminUserId, action, entityType, entityId, metadata = null }) {
    return await db.auditLog.create({
      data: {
        adminUserId,
        action,
        entityType,
        entityId: String(entityId),
        metadata: metadata ? (typeof metadata === 'object' ? metadata : { info: metadata }) : null,
      },
    });
  },

  async findMany({
    adminUserId,
    action,
    entityType,
    entityId,
    skip = 0,
    limit = 20,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = {}) {
    const where = {
      ...(adminUserId ? { adminUserId } : {}),
      ...(action ? { action } : {}),
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
    };

    const [items, total] = await Promise.all([
      db.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          adminUser: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      db.auditLog.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id) {
    return await db.auditLog.findUnique({
      where: { id },
      include: {
        adminUser: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });
  },
};

export default auditLogRepository;
