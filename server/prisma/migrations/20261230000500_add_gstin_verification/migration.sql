-- Seller GST verification: format/checksum is validated offline, the provider result is stored here.
CREATE TYPE "GstinStatus" AS ENUM ('UNVERIFIED', 'PENDING', 'VERIFIED', 'MISMATCH', 'REJECTED');

ALTER TABLE "Company" ADD COLUMN "gstinStatus" "GstinStatus" NOT NULL DEFAULT 'UNVERIFIED';
ALTER TABLE "Company" ADD COLUMN "gstinLegalName" TEXT;
ALTER TABLE "Company" ADD COLUMN "gstinCheckedAt" TIMESTAMP(3);
ALTER TABLE "Company" ADD COLUMN "gstinRawResult" JSONB;
