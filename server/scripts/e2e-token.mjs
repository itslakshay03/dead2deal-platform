/**
 * Mints the two link tokens the browser suite needs, because CI sends no mail.
 *
 * Email confirmation is a signed token; password reset is a random token stored only as a hash, so
 * neither can be recovered from the database. This script issues a fresh one through the same
 * services the API uses, so the link the browser opens is a real link, not a stub. It only ever runs
 * against the suite's own database.
 */
import { prisma } from '../src/config/db.js';
import { emailVerificationService } from '../src/services/emailVerificationService.js';
import { passwordResetService } from '../src/services/passwordResetService.js';

const [kind, email] = process.argv.slice(2);
if (!kind || !email) {
  console.error('usage: node scripts/e2e-token.mjs <verify|reset> <email>');
  process.exit(2);
}

const user = await prisma.user.findUnique({ where: { email } });
if (!user) {
  console.error(`no account for ${email}`);
  process.exit(1);
}

if (kind === 'verify') {
  console.log(emailVerificationService.issue(user.id).token);
} else if (kind === 'reset') {
  console.log((await passwordResetService.issue(user.id)).token);
} else {
  console.error(`unknown token kind: ${kind}`);
  process.exit(2);
}

await prisma.$disconnect();
