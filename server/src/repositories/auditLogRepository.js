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
    // Distinct values, not a groupBy: the aggregate form failed on this table and the failure was
    // caught, so the page fell back to its hand-written list and the new action types stayed
    // unfilterable.
    const [actions, entityTypes] = await Promise.all([
      db.auditLog.findMany({ distinct: ['action'], select: { action: true }, orderBy: { action: 'asc' } }),
      db.auditLog.findMany({ distinct: ['entityType'], select: { entityType: true }, orderBy: { entityType: 'asc' } }),
    ]);
    const shape = (rows, key) => rows.map((row) => row[key]).filter(Boolean);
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
