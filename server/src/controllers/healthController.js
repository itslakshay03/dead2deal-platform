import { checkDatabaseConnection } from '../config/db.js';

/**
 * Health check. Reports the real PostgreSQL state; there is no fallback store any more,
 * so an unreachable database is a 503, not a cheerful "ok".
 */
export async function getHealth(_req, res, next) {
  try {
    const dbStatus = await checkDatabaseConnection();

    res.status(dbStatus.connected ? 200 : 503).json({
      status: dbStatus.connected ? 'ok' : 'degraded',
      database: dbStatus.connected ? 'postgresql' : 'unavailable',
      service: 'Dead2Deal Core API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  } catch (err) {
    next(err);
  }
}
