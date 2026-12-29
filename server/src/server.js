import app from './app.js';
import { env } from './config/env.js';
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
}

startServer().catch((error) => {
  console.error('❌ Failed to start Dead2Deal backend server:', error);
  process.exit(1);
});
