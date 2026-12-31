import { randomUUID } from 'node:crypto';
import { db } from '../config/db.js';

/**
 * Disputes are written and read with plain SQL, like the order timeline and reviews: the
 * generated client in some environments predates the migration, and a dispute must not depend
 * on which client happens to be installed.
 */
const COLUMNS = `"id", "orderId", "raisedById", "againstId", "reason", "description", "status",
                 "resolution", "outcome", "resolvedById", "resolvedAt", "createdAt", "updatedAt"`;

export const disputeRepository = {
  async create({ orderId, raisedById, againstId, reason, description }) {
    const id = randomUUID();
    await db.$executeRaw`
      INSERT INTO "Dispute" ("id", "orderId", "raisedById", "againstId", "reason", "description", "status", "createdAt", "updatedAt")
      VALUES (${id}, ${orderId}, ${raisedById}, ${againstId}, ${reason}, ${description}, 'OPEN',
              (now() AT TIME ZONE 'utc'), (now() AT TIME ZONE 'utc'))
    `;
    return await this.findById(id);
  },

  async findById(id) {
    const rows = await db.$queryRawUnsafe(`SELECT ${COLUMNS} FROM "Dispute" WHERE "id" = $1 LIMIT 1`, id);
    return rows[0] || null;
  },

  async findOpenForOrder(orderId) {
    const rows = await db.$queryRawUnsafe(
      `SELECT ${COLUMNS} FROM "Dispute" WHERE "orderId" = $1 AND "status" IN ('OPEN', 'UNDER_REVIEW') ORDER BY "createdAt" DESC`,
      orderId
    );
    return rows;
  },

  async list({ orderId, raisedById, partyId, status, limit = 50, offset = 0 } = {}) {
    const where = [];
    const params = [];
    if (orderId) { params.push(orderId); where.push(`"orderId" = $${params.length}`); }
    if (raisedById) { params.push(raisedById); where.push(`"raisedById" = $${params.length}`); }
    // A dispute is raised by one side against the other, and both sides need to see it. Filtering
    // only on who raised it hid every dispute from the party it was raised against.
    if (partyId) {
      params.push(partyId);
      where.push(`("raisedById" = $${params.length} OR "againstId" = $${params.length})`);
    }
    if (status) { params.push(status); where.push(`"status" = $${params.length}`); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await db.$queryRawUnsafe(
      `SELECT ${COLUMNS} FROM "Dispute" ${clause} ORDER BY "createdAt" DESC LIMIT ${Math.min(Math.max(Number(limit) || 50, 1), 200)} OFFSET ${Math.max(Number(offset) || 0, 0)}`,
      ...params
    );
    return rows;
  },

  /**
   * A note an admin writes while working the case. Stored, so it survives a refresh and a second
   * admin sees it.
   */
  async addNote({ disputeId, authorId, body }) {
    const id = randomUUID();
    await db.$executeRaw`
      INSERT INTO "DisputeNote" ("id", "disputeId", "authorId", "body", "createdAt")
      VALUES (${id}, ${disputeId}, ${authorId}, ${body}, (now() AT TIME ZONE 'utc'))
    `;
    return { id, disputeId, authorId, body };
  },

  async listNotes(disputeId) {
    return await db.$queryRawUnsafe(
      `SELECT n."id", n."disputeId", n."authorId", n."body", n."createdAt", u."name" AS "authorName"
       FROM "DisputeNote" n
       LEFT JOIN "User" u ON u."id" = n."authorId"
       WHERE n."disputeId" = $1
       ORDER BY n."createdAt" ASC`,
      disputeId
    );
  },

  async resolve({ id, status, resolution, outcome, resolvedById }) {
    await db.$executeRaw`
      UPDATE "Dispute"
      SET "status" = ${status}, "resolution" = ${resolution}, "outcome" = ${outcome},
          "resolvedById" = ${resolvedById}, "resolvedAt" = (now() AT TIME ZONE 'utc'),
          "updatedAt" = (now() AT TIME ZONE 'utc')
      WHERE "id" = ${id} AND "status" IN ('OPEN', 'UNDER_REVIEW')
    `;
    return await this.findById(id);
  },

  async markUnderReview(id) {
    await db.$executeRaw`
      UPDATE "Dispute" SET "status" = 'UNDER_REVIEW', "updatedAt" = (now() AT TIME ZONE 'utc')
      WHERE "id" = ${id} AND "status" = 'OPEN'
    `;
    return await this.findById(id);
  },
};
