import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from '../config/db.js';
import { env } from '../config/env.js';

/**
 * Email verification.
 *
 * The token is signed rather than stored: it carries the user id and an expiry, signed with the
 * server's own secret. Nothing to leak from a table, nothing to clean up, and a token stops
 * working when it expires. Verification is recorded on the account as a timestamp, and an account
 * can only be verified once.
 */
const TTL_HOURS = 24;

const sign = (payload) => createHmac('sha256', env.JWT_SECRET).update(payload).digest('base64url');

export const emailVerificationService = {
  issue(userId) {
    const expiresAt = Date.now() + TTL_HOURS * 60 * 60 * 1000;
    const payload = `${userId}.${expiresAt}`;
    const token = `${Buffer.from(payload).toString('base64url')}.${sign(payload)}`;
    return { token, expiresAt: new Date(expiresAt) };
  },

  async verify(token) {
    if (typeof token !== 'string' || !token.includes('.')) return { ok: false, reason: 'malformed' };
    const [encoded, signature] = token.split('.');
    let payload;
    try {
      payload = Buffer.from(encoded, 'base64url').toString('utf8');
    } catch {
      return { ok: false, reason: 'malformed' };
    }
    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: 'signature' };

    const [userId, expiry] = payload.split('.');
    if (!userId || Number(expiry) <= Date.now()) return { ok: false, reason: 'expired' };

    const rows = await db.$queryRawUnsafe(
      'SELECT "id", "email", "emailVerifiedAt" FROM "User" WHERE "id" = $1 LIMIT 1',
      userId
    );
    const user = rows[0];
    if (!user) return { ok: false, reason: 'unknown' };
    if (user.emailVerifiedAt) return { ok: true, alreadyVerified: true, email: user.email };

    await db.$executeRawUnsafe(
      `UPDATE "User" SET "emailVerifiedAt" = (now() AT TIME ZONE 'utc'), "updatedAt" = (now() AT TIME ZONE 'utc') WHERE "id" = $1 AND "emailVerifiedAt" IS NULL`,
      userId
    );
    return { ok: true, alreadyVerified: false, email: user.email };
  },

  async isVerified(userId) {
    const rows = await db.$queryRawUnsafe(
      'SELECT "emailVerifiedAt" FROM "User" WHERE "id" = $1 LIMIT 1',
      userId
    );
    return Boolean(rows[0]?.emailVerifiedAt);
  },
};

export default emailVerificationService;
