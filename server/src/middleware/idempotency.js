import { db } from '../config/db.js';

/**
 * Makes a create or money request safe to retry.
 *
 * A client that sends the same Idempotency-Key twice (a double tap, a retried request, a flaky
 * network) gets the first response back instead of a second order or a second charge. The key is
 * scoped to the user and the route, so one user's key can never replay another's response.
 *
 * The key is claimed BEFORE the handler runs. Looking it up and writing it afterwards left a
 * window: two requests that arrived together both found no row, both ran, and a double tap on
 * "place order" placed two orders. A claim row with statusCode 0 means "someone is working on
 * this key right now"; the answer replaces it when the handler finishes, and a refused request
 * releases it so the same key can be retried.
 *
 * Deliberately written in SQL rather than through the generated client: the table is small and
 * the shape is fixed, and this way the middleware works even on a client generated before the
 * table existed.
 */
const CLAIM_IN_PROGRESS = 0;
const WAIT_STEP_MS = 100;
const WAIT_STEPS = 25;
const STALE_CLAIM_MS = 120_000;

export function idempotency(scope) {
  return async function idempotencyMiddleware(req, res, next) {
    const key = req.get('Idempotency-Key');
    if (!key || !req.user?.id) return next();

    const claimId = `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    const readStored = async () => {
      const rows = await db.$queryRaw`
        SELECT "statusCode", "response", "createdAt" FROM "IdempotencyKey"
        WHERE "userId" = ${req.user.id} AND "scope" = ${scope} AND "key" = ${key}
        LIMIT 1
      `;
      return rows && rows[0] ? rows[0] : null;
    };

    const claim = async () => db.$executeRaw`
      INSERT INTO "IdempotencyKey" ("id", "userId", "scope", "key", "statusCode", "response", "createdAt")
      VALUES (${claimId}, ${req.user.id}, ${scope}, ${key}, ${CLAIM_IN_PROGRESS}, '{}'::jsonb, (now() AT TIME ZONE 'utc'))
      ON CONFLICT ("userId", "scope", "key") DO NOTHING
    `;

    try {
      const claimed = await claim();

      if (!claimed) {
        // Another request owns this key. Wait for its answer instead of running the work twice.
        for (let step = 0; step < WAIT_STEPS; step += 1) {
          const row = await readStored();
          if (!row) break; // the first request failed and released the key: this one runs normally
          if (row.statusCode !== CLAIM_IN_PROGRESS) {
            res.set('Idempotent-Replay', 'true');
            return res.status(row.statusCode).json(row.response);
          }
          const age = Date.now() - new Date(row.createdAt).getTime();
          if (age > STALE_CLAIM_MS) {
            // A claim that never finished (a crashed request) must not block this key forever.
            await db.$executeRaw`
              DELETE FROM "IdempotencyKey"
              WHERE "userId" = ${req.user.id} AND "scope" = ${scope} AND "key" = ${key} AND "statusCode" = ${CLAIM_IN_PROGRESS}
            `.catch(() => null);
            if (await claim()) return runHandler();
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS));
        }

        const row = await readStored();
        if (row && row.statusCode === CLAIM_IN_PROGRESS) {
          return res.status(409).json({
            success: false,
            message: 'This request is already being processed. Wait for it to finish instead of sending it again.',
          });
        }
        if (!row) return next();
        res.set('Idempotent-Replay', 'true');
        return res.status(row.statusCode).json(row.response);
      }
    } catch (err) {
      // The table is missing or the database is down: let the request run rather than blocking a
      // legitimate action. The failure surfaces on its own.
      console.error('idempotency claim failed:', err.message);
      return next();
    }

    return runHandler();

    function runHandler() {
      const originalJson = res.json.bind(res);
      res.json = (body) => {
        // Only a success is worth replaying; a refusal stays retryable with the same key, so its
        // claim is released instead of being stored.
        if (res.statusCode >= 200 && res.statusCode < 300) {
          return db
            .$executeRaw`
              UPDATE "IdempotencyKey"
              SET "statusCode" = ${res.statusCode}, "response" = ${JSON.stringify(body)}::jsonb
              WHERE "id" = ${claimId}
            `
            .catch((err) => console.error('idempotency store failed:', err.message))
            .then(() => originalJson(body));
        }
        return db
          .$executeRaw`DELETE FROM "IdempotencyKey" WHERE "id" = ${claimId}`
          .catch((err) => console.error('idempotency release failed:', err.message))
          .then(() => originalJson(body));
      };
      return next();
    }
  };
}

export default idempotency;
