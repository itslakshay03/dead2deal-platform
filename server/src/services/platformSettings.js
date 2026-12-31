import { db } from '../config/db.js';

/**
 * Settings the client supplies through the admin desk, stored in the database.
 *
 * These are commercial and tax values, not code: the platform has no defaults for them, and a
 * value entered here is what the order path reads. The environment variable remains a fallback
 * for a deployment that configures a single rate outside the app.
 */
const GOODS_GST_KEY = 'goods_gst_rates';
// Where the rates came from. 'placeholder' means the platform seeded a starting rate so the demo
// can run; 'client' means the client entered or confirmed the numbers. The admin desk shows a
// notice on the placeholder value, so nobody mistakes a seeded rate for a confirmed one.
const GOODS_GST_SOURCE_KEY = 'goods_gst_rates_source';

export async function getGoodsGstRates(client = db) {
  try {
    const rows = await client.$queryRawUnsafe(
      `SELECT "value" FROM "PlatformSetting" WHERE "key" = $1 LIMIT 1`,
      GOODS_GST_KEY
    );
    if (!rows.length) return {};
    const parsed = JSON.parse(rows[0].value);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    // The table may not exist yet in an environment that has not run the migration; a missing
    // setting is the same as an unconfigured one.
    return {};
  }
}

export async function getGoodsGstRateSource(client = db) {
  try {
    const rows = await client.$queryRawUnsafe(
      `SELECT "value" FROM "PlatformSetting" WHERE "key" = $1 LIMIT 1`,
      GOODS_GST_SOURCE_KEY
    );
    if (!rows.length) return null;
    return String(rows[0].value || '').replace(/"/g, '') || null;
  } catch {
    return null;
  }
}

export async function setGoodsGstRates(rates, client = db, source = 'client') {
  const clean = {};
  for (const [category, value] of Object.entries(rates || {})) {
    if (value === null || value === undefined || value === '') continue;
    const rate = Number(value);
    if (!Number.isFinite(rate) || rate < 0 || rate > 28) continue;
    clean[category] = rate;
  }
  await client.$executeRawUnsafe(
    `INSERT INTO "PlatformSetting" ("key", "value", "updatedAt")
     VALUES ($1, $2, (now() AT TIME ZONE 'utc'))
     ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updatedAt" = EXCLUDED."updatedAt"`,
    GOODS_GST_KEY,
    JSON.stringify(clean)
  );
  await client.$executeRawUnsafe(
    `INSERT INTO "PlatformSetting" ("key", "value", "updatedAt")
     VALUES ($1, $2, (now() AT TIME ZONE 'utc'))
     ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updatedAt" = EXCLUDED."updatedAt"`,
    GOODS_GST_SOURCE_KEY,
    JSON.stringify(source)
  );
  return clean;
}
