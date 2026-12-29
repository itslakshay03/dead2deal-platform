import { createHash, randomBytes } from 'node:crypto';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { hashPassword } from '../utils/password.js';

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

/**
 * Password reset tokens are stored only as SHA-256 hashes, expire after
 * PASSWORD_RESET_TTL_MINUTES and are single use.
 */
export const passwordResetService = {
  async issue(userId) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_TTL_MINUTES * 60 * 1000);

    await db.$transaction(async (tx) => {
      // Only the newest link stays valid.
      await tx.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
      await tx.passwordResetToken.create({
        data: { userId, tokenHash: hashToken(token), expiresAt },
      });
    });

    return { token, expiresAt };
  },

  /**
   * Consumes a reset token and sets the new password.
   * Returns the user on success, or null when the token is unknown, used or expired.
   */
  async consume(token, newPassword) {
    const record = await db.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    const passwordHash = await hashPassword(newPassword);

    await db.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      if (claimed.count !== 1) {
        const error = new Error('This password reset link has already been used.');
        error.statusCode = 400;
        throw error;
      }

      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      // Every existing session is invalidated when the password changes.
      await tx.refreshToken.deleteMany({ where: { userId: record.userId } });
    });

    return record.user;
  },
};

export default passwordResetService;
