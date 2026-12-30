import { randomUUID } from 'node:crypto';

/**
 * Gives every request an id and writes one line about it when it finishes.
 *
 * There is no hosted error tracker wired into this build: that needs the client's own account
 * and key. What this does instead is make every request traceable from the logs alone, so when
 * something goes wrong the host's log collector has a request id, a status, a duration and a
 * timestamp to search on. The lines are JSON so a collector can parse them without a pattern.
 */
export function requestLog(req, res, next) {
  const startedAt = process.hrtime.bigint();
  const incoming = req.get('x-request-id');
  req.id = (incoming && incoming.length <= 64 ? incoming : randomUUID());
  res.setHeader('X-Request-Id', req.id);

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const line = {
      at: new Date().toISOString(),
      level: res.statusCode >= 500 ? 'error' : 'info',
      kind: 'request',
      requestId: req.id,
      method: req.method,
      // The path only: query strings can carry tokens and personal data.
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      ms: Math.round(ms),
      userId: req.user?.id || null,
    };
    // 4xx are the caller's mistakes and are not worth a log line per request on a busy day.
    if (res.statusCode < 400) return;
    process.stderr.write(`${JSON.stringify(line)}\n`);
  });

  next();
}

export default requestLog;
