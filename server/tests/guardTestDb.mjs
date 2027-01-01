/**
 * A test run must never touch the platform's real database.
 *
 * A run of this suite against the production connection string left twelve
 * accounts, an order and a payment behind in the live data. The suite deletes
 * what it creates, but only for rows it finished creating: a run pointed at the
 * wrong database is exactly the case where that cleanup does not happen.
 *
 * So the suite refuses to start unless the database is a local test database,
 * or the operator has said out loud that they mean a remote one.
 */
const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '::1', 'postgres', 'db'];

function refuse(message) {
  console.error(`\n[test-db-guard] ${message}`);
  console.error('[test-db-guard] Point DATABASE_URL at a local test database, or set D2D_ALLOW_REMOTE_TEST_DB=1 if you really mean a remote one.\n');
  process.exit(1);
}

export function assertTestDatabase() {
  if (process.env.D2D_ALLOW_REMOTE_TEST_DB === '1') return;
  if (String(process.env.NODE_ENV || '').toLowerCase() === 'production') {
    refuse('NODE_ENV is production, so the test suite will not run.');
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

assertTestDatabase();
