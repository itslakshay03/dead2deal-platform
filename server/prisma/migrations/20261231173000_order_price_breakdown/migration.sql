-- Freeze the price breakdown on the order at creation time.
--
-- Every column is nullable on purpose: an order placed before the platform had a commission or
-- GST setting configured carries NULL there, which the payout path already treats as "cannot
-- compute, needs configuration" rather than silently using a default.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "unitPrice"         DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "subtotal"          DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "commissionPercent" DECIMAL(5, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "commissionAmount"  DECIMAL(14, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "gstRatePercent"    DECIMAL(5, 2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "gstAmount"         DECIMAL(14, 2);
