import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env, allowedOrigins } from './config/env.js';
import apiRouter from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { globalLimiter } from './middleware/rateLimiters.js';
import { requestLog } from './middleware/requestLog.js';
import { compress } from './middleware/compress.js';
import { storageDriver, localUploadDir } from './utils/storage.js';
import { stripSecrets } from './utils/userSelect.js';

const app = express();

// Only trust proxy headers when the deployment actually sits behind a proxy/CDN,
// otherwise rate limiting and client IPs can be spoofed with X-Forwarded-For.
if (env.TRUST_PROXY) {
  app.set('trust proxy', env.TRUST_PROXY);
}
app.disable('x-powered-by');

app.use(helmet());

const isLocalOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

// CORS: explicit allowlist. Requests from any other origin are rejected, in every environment.
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // curl, server-to-server, native apps
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) return callback(null, true);
      if (env.NODE_ENV !== 'production' && isLocalOrigin(normalized)) return callback(null, true);

      const error = new Error(`Origin ${origin} is not allowed to call this API.`);
      error.statusCode = 403;
      return callback(error);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

// Development image storage: uploaded files are served from here. In production images live
// on Cloudinary and this route is not mounted.
if (storageDriver === 'local') {
  app.use('/uploads', express.static(localUploadDir, { maxAge: '1h' }));
}

// The raw body is kept so a gateway webhook can be verified byte-for-byte before its
// contents are trusted.
app.use(express.json({
  limit: '1mb',
  verify: (req, res, buf) => {
    if (req.originalUrl && req.originalUrl.includes('/payments/webhook')) {
      req.rawBody = Buffer.from(buf);
    }
  },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// No response leaves this service with a password hash in it, whatever relation a handler
// happened to include. The repositories select the public user shape; this is the net under it.
app.use((req, res, next) => {
  const sendJson = res.json.bind(res);
  res.json = (body) => sendJson(stripSecrets(body));
  next();
});

app.use(requestLog);
app.use(compress);

app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'Dead2Deal Core API',
    status: 'online',
    documentation: '/api/health',
  });
});

app.use('/api', globalLimiter, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
