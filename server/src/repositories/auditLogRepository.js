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
    // Distinct values straight from the table. Prisma's findMany({ distinct }) applies the
    // distinct in memory over the rows it fetched and the orderBy on an enum column made the
    // whole call fail, so the menu only ever showed what the current page happened to hold -
    // ORDER_BREAKDOWN_RECONSTRUCTED sat on page 2 and could not be filtered for.
    const [actionRows, entityRows] = await Promise.all([
      db.$queryRaw`SELECT DISTINCT "action"::text AS value FROM "AuditLog" WHERE "action" IS NOT NULL ORDER BY 1`,
      db.$queryRaw`SELECT DISTINCT "entityType"::text AS value FROM "AuditLog" WHERE "entityType" IS NOT NULL ORDER BY 1`,
    ]);
    return {
      actions: (actionRows || []).map((row) => row.value).filter(Boolean),
      entityTypes: (entityRows || []).map((row) => row.value).filter(Boolean),
    };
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
