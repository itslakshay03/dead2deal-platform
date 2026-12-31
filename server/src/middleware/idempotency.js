import { db } from '../config/db.js';

/**
 * Makes a create or money request safe to retry.
 *
 * A client that sends the same Idempotency-Key twice (a double tap, a retried request, a flaky
 * network) gets the first response back instead of a second order or a second charge. The key is
 * scoped to the user and the route, so one user's key can never replay another's response.
 *
 * Deliberately written in SQL rather than through the generated client: the table is small and
 * the shape is fixed, and this way the middleware works even on a client generated before the
 * table existed.
 */
export function idempotency(scope) {
  return async function idempotencyMiddleware(req, res, next) {
    const key = req.get('Idempotency-Key');
    if (!key || !req.user?.id) return next();

    try {
      const rows = await db.$queryRaw`
        SELECT "statusCode", "response" FROM "IdempotencyKey"
        WHERE "userId" = ${req.user.id} AND "scope" = ${scope} AND "key" = ${key}
        LIMIT 1
      `;
      if (rows && rows.length > 0) {
        res.set('Idempotent-Replay', 'true');
        return res.status(rows[0].statusCode).json(rows[0].response);
      }
    } catch (err) {
      // The table is missing or the database is down: let the request run rather than blocking a
      // legitimate action. The failure surfaces on its own.
      console.error('idempotency lookup failed:', err.message);
      return next();
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      // Only a success is worth replaying; a refusal stays retryable with the same key.
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // The key is stored BEFORE the response goes out. Writing it in the background let a
        // retry that arrived a few milliseconds later miss the row and create a second record,
        // which is exactly what this middleware exists to prevent.
        return db
          .$executeRaw`
            INSERT INTO "IdempotencyKey" ("id", "userId", "scope", "key", "statusCode", "response")
            VALUES (${`idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`}, ${req.user.id}, ${scope}, ${key}, ${res.statusCode}, ${JSON.stringify(body)}::jsonb)
            ON CONFLICT ("userId", "scope", "key") DO NOTHING
          `
          .catch((err) => console.error('idempotency store failed:', err.message))
          .then(() => originalJson(body));
      }
      return originalJson(body);
    };
    return next();
  };
}

export default idempotency;
