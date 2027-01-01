-- The seller's settlement account. The profile form collected these values and had
-- nowhere to put them, so nothing a seller typed was ever stored.
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "payoutAccountHolder" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "payoutAccountNumber" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "payoutIfsc" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "payoutUpiId" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "payoutUpdatedAt" TIMESTAMP(3);
