import app from './app.js';
import { env } from './config/env.js';
import { platformConfig } from './config/payments.js';
import { checkDatabaseConnection, disconnectDatabase } from './config/db.js';

async function startServer() {
  const dbStatus = await checkDatabaseConnection();

  if (!dbStatus.connected) {
    console.error('❌ Cannot reach PostgreSQL. The API will not start without a database.');
    console.error(`   DATABASE_URL host: ${new URL(env.DATABASE_URL).host}`);
    console.error(`   Reason: ${dbStatus.error}`);
    process.exit(1);
  }

  console.log(`🔌 Database status: ${dbStatus.provider} (ready)`);

  // Loud, once, at boot: without a commission rate every new order is refused, and the person
  // reading the logs should learn it here rather than from a seller who cannot be paid.
  if (!platformConfig.commissionPercent) {
    console.warn('⚠️  PLATFORM_COMMISSION_PERCENT is not set. Orders cannot be priced: order creation will be refused until it is configured.');
  }

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Dead2Deal Backend API running on port ${env.PORT} [${env.NODE_ENV}]`);
    console.log(`📡 Health endpoint: http://localhost:${env.PORT}/api/health`);
  });

  const shutdown = (signal) => {
    console.log(`\n🛑 Received ${signal}. Shutting down Dead2Deal server...`);
    server.close(async () => {
      await disconnectDatabase().catch(() => null);
      console.log('✅ HTTP server closed. Process terminating.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // An exception outside a request, or a promise nobody handled, leaves the process in a state
  // nobody can reason about. Log one parseable line and exit non-zero so the host restarts a
  // clean process; staying up would keep serving from a broken one.
  const fatal = (kind, detail) => {
    process.stderr.write(`${JSON.stringify({
      at: new Date().toISOString(),
      level: 'error',
      kind,
      message: detail?.message ? String(detail.message) : String(detail),
      stack: detail?.stack ? String(detail.stack).split('\n').slice(0, 8).join(' | ') : null,
    })}\n`);
    process.exit(1);
  };
  process.on('uncaughtException', (err) => fatal('uncaught_exception', err));
  process.on('unhandledRejection', (reason) => fatal('unhandled_rejection', reason));
}

startServer().catch((error) => {
  console.error('❌ Failed to start Dead2Deal backend server:', error);
  process.exit(1);
});
