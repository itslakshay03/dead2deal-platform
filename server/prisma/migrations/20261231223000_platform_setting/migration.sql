-- Settings the client supplies through the admin desk (for example the goods GST rate per
-- category). No defaults are seeded: an absent row means unconfigured.
CREATE TABLE IF NOT EXISTS "PlatformSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);
