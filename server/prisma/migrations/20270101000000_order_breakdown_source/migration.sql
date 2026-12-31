-- Where an order's money breakdown came from. NULL means the platform priced it at order time;
-- 'reconstructed' marks an order placed before the breakdown was recorded, filled in later from
-- its own total and the settings in force. The admin desk says so on screen.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "breakdownSource" TEXT;
