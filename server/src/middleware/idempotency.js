import { db } from '../config/db.js';

/**
 * Makes a create or money request safe to retry.
 *
 * A client that sends the same Idempotency-Key twice (a double tap, a retried request, a flaky
 * network) gets the first response back instead of a second order or a second charge. The key is
 * scoped to the user and the route, so one user's key can never replay another's response.
 *
 * Without the header the request behaves exactly as before; this is protection for callers that
 * opt in, not a behaviour change for everyone.
 */
export function idempotency(scope) {
  return async function idempotencyMiddleware(req, res, next) {
    const key = req.get('Idempotency-Key');
    if (!key || !req.user?.id) return next();

    try {
      const existing = await db.idempotencyKey.findUnique({
        where: { userId_scope_key: { userId: req.user.id, scope, key } },
      });
      if (existing) {
        res.set('Idempotent-Replay', 'true');
        return res.status(existing.statusCode).json(existing.response);
      }
    } catch (err) {
      // The table is missing or the database is down: fall through and let the request run
      // rather than blocking a legitimate action. The failure will surface on its own.
      console.error('idempotency lookup failed:', err.message);
      return next();
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      // Only a success is worth replaying; a refusal should be retryable with the same key.
      if (res.statusCode >= 200 && res.statusCode < 300) {
        db.idempotencyKey
          .create({ data: { userId: req.user.id, scope, key, statusCode: res.statusCode, response: body } })
          .catch((err) => console.error('idempotency store failed:', err.message));
      }
      return originalJson(body);
    };
    return next();
  };
}

export default idempotency;
