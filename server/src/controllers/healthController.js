import { checkDatabaseConnection } from '../config/db.js';
import { platformConfig } from '../config/payments.js';

/**
 * Configuration the platform needs before it can price an order or print a document.
 * Missing values are reported, not filled in: a guessed commission would move real money.
 */
function configWarnings() {
  const warnings = [];
  if (!platformConfig.commissionPercent) {
    warnings.push('PLATFORM_COMMISSION_PERCENT is not set: new orders are refused until the commission rate is configured.');
  }
  return warnings;
}

/**
 * Health check. Reports the real PostgreSQL state; there is no fallback store any more,
 * so an unreachable database is a 503, not a cheerful "ok".
 */
export async function getHealth(_req, res, next) {
  try {
    const dbStatus = await checkDatabaseConnection();

    const warnings = configWarnings();

    res.status(dbStatus.connected ? 200 : 503).json({
      // Missing configuration makes the platform degraded, not down: the site still answers and
      // the pages still load, but an order cannot be priced until it is set.
      status: !dbStatus.connected ? 'degraded' : warnings.length ? 'degraded' : 'ok',
      database: dbStatus.connected ? 'postgresql' : 'unavailable',
      service: 'Dead2Deal Core API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      warnings,
    });
  } catch (err) {
    next(err);
  }
}
