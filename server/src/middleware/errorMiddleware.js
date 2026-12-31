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
    const formattedErrors = err.issues.map((e) => ({
      path: e.path.join('.'),
      message: e.message,
    }));
    // The first problem is the message. A bare "Validation failed." hid the one sentence the
    // person needed ("Quantity must be a whole number of units") behind a generic banner.
    return res.status(400).json({
      success: false,
      message: formattedErrors[0]?.message || 'Validation failed.',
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

  // Prisma's own error codes, translated. Without this a missing record reads as a 500 with
  // "An operation failed because it depends on one or more records that were required but not
  // found" in the body, which tells the caller nothing and tells an attacker the table shape.
  const prismaCode = err?.code;
  if (prismaCode === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'The record you asked for does not exist.',
      requestId: req?.id || undefined,
    });
  }
  if (prismaCode === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'That record already exists.',
      requestId: req?.id || undefined,
    });
  }
  if (prismaCode === 'P2000' || prismaCode === 'P2003' || prismaCode === 'P2023') {
    return res.status(422).json({
      success: false,
      message: 'One of the values is outside the allowed range or length.',
      requestId: req?.id || undefined,
    });
  }
  if (prismaCode === 'P2024' || prismaCode === 'P1001') {
    return res.status(503).json({
      success: false,
      message: SERVICE_UNAVAILABLE_MESSAGE,
      requestId: req?.id || undefined,
    });
  }
  if (/out of range|value too long|invalid value for|numeric field overflow/i.test(String(err?.message || ''))) {
    return res.status(422).json({
      success: false,
      message: 'One of the values is outside the allowed range or length.',
      requestId: req?.id || undefined,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  // A 500's own message can name a table, a column or a file path. The caller gets a generic
  // sentence and the request id; the detail goes to the log line below.
  const message = statusCode >= 500 ? 'Something went wrong on our side. The request id below identifies it.' : (err.message || 'Request failed');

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
