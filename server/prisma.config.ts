// Prisma 7 moved the connection URL out of schema.prisma. The CLI reads it from here for
// generate and migrate; the running API builds its own client with the pg driver adapter.
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  datasource: {
    url: env('DATABASE_URL'),
  },
});
