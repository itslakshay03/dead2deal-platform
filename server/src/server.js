import app from './app.js';
import { env } from './config/env.js';
import { checkDatabaseConnection } from './config/db.js';

async function startServer() {
  try {
    const dbStatus = await checkDatabaseConnection();
    console.log(`🔌 Database status: ${dbStatus.provider} (${dbStatus.connected ? 'ready' : 'offline'})`);

    const server = app.listen(env.PORT, () => {
      console.log(`🚀 Dead2Deal Backend API running on port ${env.PORT} [${env.NODE_ENV}]`);
      console.log(`📡 Health endpoint: http://localhost:${env.PORT}/api/health`);
      console.log(`🔒 Client allowed origin: ${env.CLIENT_URL}`);
    });

    const shutdown = (signal) => {
      console.log(`\n🛑 Received ${signal}. Gracefully shutting down Dead2Deal server...`);
      server.close(() => {
        console.log('✅ HTTP server closed. Process terminating.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ Failed to start Dead2Deal backend server:', error);
    process.exit(1);
  }
}

startServer();
