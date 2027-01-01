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

  /**
   * The action and entity types the log actually holds, so the desk's filters cover the rows it
   * can see. A hand-written list in the page silently left out every action added after it was
   * written: GOODS_GST_RATES_UPDATED, GSTIN_VERIFIED, ORDER_BREAKDOWN_RECONSTRUCTED and the
   * PlatformSetting and Company entity types could only be found by scrolling.
   */
  async facets() {
    const [actions, entityTypes] = await Promise.all([
      db.auditLog.groupBy({ by: ['action'], _count: { _all: true } }),
      db.auditLog.groupBy({ by: ['entityType'], _count: { _all: true } }),
    ]);
    const shape = (rows, key) => rows
      .map((row) => ({ value: row[key], count: row._count?._all || 0 }))
      .filter((row) => row.value)
      .sort((a, b) => String(a.value).localeCompare(String(b.value)));
    return { actions: shape(actions, 'action'), entityTypes: shape(entityTypes, 'entityType') };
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
