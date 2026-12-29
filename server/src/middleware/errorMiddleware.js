import { ZodError } from 'zod';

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
export function errorHandler(err, _req, res, _next) {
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

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';

  if (statusCode >= 500) {
    console.error('💥 Unhandled error:', err);
  } else {
    // Expected refusals (bad request, forbidden, conflict, rate limit) are not crashes.
    console.warn(`⚠️  ${statusCode}: ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(statusCode >= 500 && process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
}
