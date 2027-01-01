-- Sign-out has to end the access token, not only the refresh token. Every access token issued
-- before this instant is refused, so a signed-out session cannot keep working until it expires.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tokenValidFrom" TIMESTAMP(3);
