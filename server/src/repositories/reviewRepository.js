import { randomUUID } from 'node:crypto';
import { db } from '../config/db.js';

/**
 * Reviews are written and read with plain SQL, for the same reason the order timeline is: the
 * generated client in some environments predates the migration, and a review must not depend on
 * which client happens to be installed.
 */
export const reviewRepository = {
  async findByOrderAndSide(orderId, side) {
    const rows = await db.$queryRaw`
      SELECT "id", "orderId", "authorId", "subjectId", "side", "rating", "comment", "createdAt"
      FROM "Review" WHERE "orderId" = ${orderId} AND "side" = ${side} LIMIT 1
    `;
    return rows[0] || null;
  },

  async create({ orderId, authorId, subjectId, side, rating, comment }) {
    const id = randomUUID();
    await db.$executeRaw`
      INSERT INTO "Review" ("id", "orderId", "authorId", "subjectId", "side", "rating", "comment", "createdAt")
      VALUES (${id}, ${orderId}, ${authorId}, ${subjectId}, ${side}, ${rating}, ${comment},
              (now() AT TIME ZONE 'utc'))
    `;
    const rows = await db.$queryRaw`SELECT * FROM "Review" WHERE "id" = ${id}`;
    return rows[0];
  },

  async listForSubject(subjectId, { limit = 20 } = {}) {
    return await db.$queryRaw`
      SELECT r."id", r."rating", r."comment", r."createdAt", r."side",
             u."name" AS "authorName", c."companyName" AS "authorCompany"
      FROM "Review" r
      LEFT JOIN "User" u ON u."id" = r."authorId"
      LEFT JOIN "Company" c ON c."id" = u."companyId"
      WHERE r."subjectId" = ${subjectId}
      ORDER BY r."createdAt" DESC
      LIMIT ${limit}
    `;
  },

  async summaryForSubject(subjectId) {
    const rows = await db.$queryRaw`
      SELECT COUNT(*)::int AS "count", AVG("rating")::float AS "average"
      FROM "Review" WHERE "subjectId" = ${subjectId}
    `;
    const row = rows[0] || { count: 0, average: null };
    return { count: row.count || 0, average: row.count ? Math.round(row.average * 10) / 10 : null };
  },
};
