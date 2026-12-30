import './env.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

// Single Prisma client for the process. There is no in-memory fallback: if PostgreSQL is
// unreachable the API refuses to start, rather than serving demo data that looks real.
// Prisma 7 needs a driver adapter: the client no longer opens its own connection pool.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

const createClient = () =>
  new PrismaClient({
    adapter,
    log: [
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

const globalForPrisma = globalThis;
export const prisma = globalForPrisma.__dead2dealPrisma ?? createClient();
// Reuse the same client across `node --watch` restarts in development.
globalForPrisma.__dead2dealPrisma = prisma;

prisma.$on('error', (event) => {
  console.error('⚠️ Prisma Client Error:', event.message);
});

// Prisma keeps the model's uppercase name as the client accessor (`rFQ`), while the
// repositories call it `rfq`. Everything else is passed straight through.
const ACCESSOR_ALIASES = { rfq: 'rFQ' };

const withAliases = (client) =>
  new Proxy(client, {
    get(target, prop, receiver) {
      if (typeof prop !== 'string') return Reflect.get(target, prop, receiver);
      const accessor = ACCESSOR_ALIASES[prop] ?? prop;
      const value = target[accessor];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });

export const db = new Proxy(
  {},
  {
    get(_target, prop) {
      if (typeof prop !== 'string') return undefined;

      if (prop === '$transaction') {
        return (input, options) => {
          if (typeof input === 'function') {
            return prisma.$transaction((tx) => input(withAliases(tx)), options);
          }
          return prisma.$transaction(input, options);
        };
      }

      const accessor = ACCESSOR_ALIASES[prop] ?? prop;
      const value = prisma[accessor];
      return typeof value === 'function' ? value.bind(prisma) : value;
    },
  }
);

/**
 * Round-trip check against PostgreSQL. Used by the health endpoint and at boot.
 */
export async function checkDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true, provider: 'postgresql' };
  } catch (error) {
    return { connected: false, provider: 'postgresql', error: error.message };
  }
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}
