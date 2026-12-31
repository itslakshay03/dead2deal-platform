-- Tax on the goods, and the identifiers an invoice needs.
--
-- Every column is nullable: an order placed before a rate or a GSTIN existed carries NULL, which
-- the invoice reads as "not configured" and answers with a proforma document rather than a guess.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "hsnCode"             TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "placeOfSupply"       TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "goodsGstRatePercent" DECIMAL(5, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "goodsGstAmount"      DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "cgstAmount"          DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "sgstAmount"          DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "igstAmount"          DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "freightAmount"       DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "invoiceNumber"       TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Order_invoiceNumber_key" ON "Order"("invoiceNumber");
ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "hsnCode" TEXT;
