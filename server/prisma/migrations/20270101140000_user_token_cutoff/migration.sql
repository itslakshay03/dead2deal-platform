-- Sign-out has to end the access token, not only the refresh token. The account's token version is
-- carried in every token it issues and raised on sign-out, so tokens from the session that ended are
-- refused instead of working until they expire.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;
