import { ZodError } from 'zod';

/**
 * A database that is down or out of connections is not the caller's fault and is not a crash in
 * the request. Without this, Prisma's own text ("Server has closed the connection", plus the
 * query) reaches the client, which reads as the platform being broken and leaks internals.
 */
export function isDatabaseUnavailable(err) {
  if (!err) return false;
  const code = err.code || err.errorCode;
  if (code === 'P1001' || code === 'P1002' || code === 'P1017' || code === 'P2024') return true;
  const message = String(err.message || '');
  return (
    message.includes('Server has closed the connection') ||
    message.includes("Can't reach database server") ||
    message.includes('Timed out fetching a new connection') ||
    message.includes('too many clients already')
  );
}

export const SERVICE_UNAVAILABLE_MESSAGE =
  'The platform is temporarily unavailable. Please try again in a moment.';

/**
 * 404 Not Found handler for undefined API routes
 */
export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global centralized error handler
 */
export function errorHandler(err, req, res, _next) {
  // Handle Zod schema validation errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      path: e.path.join('.'),
      message: e.message,
    }));
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: formattedErrors,
    });
  }

  // Handle JSON parse error (e.g. malformed body)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload in request body.',
    });
  }

  if (isDatabaseUnavailable(err)) {
    process.stderr.write(`${JSON.stringify({
      at: new Date().toISOString(), level: 'error', kind: 'database_unavailable',
      requestId: req?.id || null, message: err.message,
    })}\n`);
    return res.status(503).json({
      success: false,
      message: SERVICE_UNAVAILABLE_MESSAGE,
      requestId: req?.id || undefined,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';

  if (statusCode >= 500) {
    process.stderr.write(`${JSON.stringify({
      at: new Date().toISOString(), level: 'error', kind: 'unhandled',
      requestId: req?.id || null, method: req?.method, path: (req?.originalUrl || '').split('?')[0],
      status: statusCode, message, stack: err?.stack ? String(err.stack).split('\n').slice(0, 6).join(' | ') : null,
    })}\n`);
  } else {
    // Expected refusals (bad request, forbidden, conflict, rate limit) are not crashes.
    console.warn(`⚠️  ${statusCode}: ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(statusCode >= 500 && req?.id ? { requestId: req.id } : {}),
    ...(statusCode >= 500 && process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
}
