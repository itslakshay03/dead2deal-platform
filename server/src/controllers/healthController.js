import { checkDatabaseConnection } from '../config/db.js';

/**
 * Health check endpoint controller.
 * Reports database status clearly ("postgresql" or "memory-fallback") without exposing credentials.
 */
export async function getHealth(_req, res, next) {
  try {
    const dbStatus = await checkDatabaseConnection();
    const databaseState = dbStatus.provider === 'postgresql' ? 'postgresql' : 'memory-fallback';

    res.status(200).json({
      status: 'ok',
      database: databaseState,
      service: 'Dead2Deal Core API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  } catch (err) {
    next(err);
  }
}
