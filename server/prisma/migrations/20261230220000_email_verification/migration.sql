-- Email verification state for accounts. Null means "not verified yet"; the timestamp is when it
-- was verified. Nothing is backfilled: every existing account is unverified until it proves it
-- owns its address.
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
