/**
 * Mints the two link tokens the browser suite needs, because CI sends no mail.
 *
 * Email confirmation is a signed token; password reset is a random token stored only as a hash, so
 * neither can be recovered from the database. This script issues a fresh one through the same
 * services the API uses, so the link the browser opens is a real link, not a stub.
 *
 * It runs only against a local test database. The check below is the same rule the test suite
 * applies (see server/tests/guardTestDb.mjs): a token minted against the platform's real database
 * would be a real, working link for a real account, which is the one thing this script must never
 * produce. There is no override here on purpose: the suite has one because a person may mean a
 * remote test database; a token script has no such case.
 */
const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '::1', 'postgres', 'db'];

function refuse(message) {
  console.error(`\n[e2e-token] ${message}`);
  console.error('[e2e-token] This script mints real account links, so it refuses to run against anything but a local test database.\n');
  process.exit(1);
}

function assertLocalTestDatabase() {
  if (String(process.env.NODE_ENV || '').toLowerCase() === 'production') {
    refuse('NODE_ENV is production.');
  }
  const url = process.env.DATABASE_URL;
  if (!url) refuse('DATABASE_URL is not set, so there is no test database to run against.');
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    refuse('DATABASE_URL is not a valid connection string.');
  }
  if (!LOCAL_HOSTS.includes(host)) {
    refuse(`DATABASE_URL points at "${host}", which is not a local test database.`);
  }
}

assertLocalTestDatabase();

// Loaded only after the guard has passed, so no database module is even imported on a refusal.
const { prisma } = await import('../src/config/db.js');
const { emailVerificationService } = await import('../src/services/emailVerificationService.js');
const { passwordResetService } = await import('../src/services/passwordResetService.js');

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
