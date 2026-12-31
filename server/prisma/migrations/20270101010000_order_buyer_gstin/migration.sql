-- The GSTIN the buyer wants on the invoice, when their company record has none.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "buyerGstin" TEXT;
