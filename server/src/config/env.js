import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// Secrets that have shipped inside this repository before. Booting with any of them is
// treated as "no secret set", so a copied .env or an old deployment cannot come up green.
const BURNED_SECRETS = new Set([
  'dead2deal_dev_jwt_access_secret_super_secure_key_2026',
  'dead2deal_dev_jwt_refresh_secret_super_secure_key_2026',
]);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    CLIENT_URL: z.string().url('CLIENT_URL must be a full URL, e.g. https://dead2deal.com'),
    EXTRA_CORS_ORIGINS: z.string().optional(),

    DATABASE_URL: z
      .string()
      .min(1, 'DATABASE_URL is required. There is no in-memory fallback any more.')
      .refine((value) => /^postgres(ql)?:\/\//.test(value), {
        message: 'DATABASE_URL must be a postgresql:// connection string',
      }),

    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32'),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32'),
    JWT_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

    // Password reset
    PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(60),

    // Outbound email (password reset). Required in production.
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: z
      .string()
      .optional()
      .transform((value) => value === 'true'),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z.string().optional(),

    // Local storage fallback (development only): where uploaded images are written, and the
    // public base URL used to build their links.
    LOCAL_UPLOAD_DIR: z.string().optional(),
    PUBLIC_API_URL: z.string().url().optional(),

    // Cloudinary cloud storage
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),

    // Rate limiting
    RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
    // 300 per 15 minutes throttled ordinary browsing: a marketplace page loads a dozen requests and
    // a visitor comparing a few lots went over the ceiling in minutes. 1500 keeps a real ceiling.
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(1500),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    PASSWORD_RESET_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),

    // Express "trust proxy" setting (hops or subnet), only when running behind a proxy/CDN.
    TRUST_PROXY: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (BURNED_SECRETS.has(data.JWT_SECRET)) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'This JWT_SECRET was published in the repository and must not be used. Generate a new one.',
      });
    }
    if (BURNED_SECRETS.has(data.JWT_REFRESH_SECRET)) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'This JWT_REFRESH_SECRET was published in the repository and must not be used. Generate a new one.',
      });
    }
    if (data.JWT_SECRET === data.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must differ from JWT_SECRET.',
      });
    }

    if (data.NODE_ENV === 'production') {
      const requiredInProduction = [
        ['CLOUDINARY_CLOUD_NAME', 'Cloud storage (product images) is required in production.'],
        ['CLOUDINARY_API_KEY', 'Cloud storage (product images) is required in production.'],
        ['CLOUDINARY_API_SECRET', 'Cloud storage (product images) is required in production.'],
        ['SMTP_HOST', 'Outbound email is required in production, otherwise password reset silently fails.'],
        ['MAIL_FROM', 'MAIL_FROM is required in production so password reset emails have a sender.'],
      ];
      for (const [key, message] of requiredInProduction) {
        if (!data[key]) {
          ctx.addIssue({ code: 'custom', path: [key], message });
        }
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid or missing environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  console.error('   See server/.env.example for the full list.');
  process.exit(1);
}

export const env = parsed.data;

// Comma-separated list of browser origins allowed to call this API.
export const allowedOrigins = [
  env.CLIENT_URL,
  ...(env.EXTRA_CORS_ORIGINS ? env.EXTRA_CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean) : []),
].map((origin) => origin.replace(/\/+$/, ''));
