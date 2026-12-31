-- A serial per financial year, so an invoice number is a position in a series rather than a
-- slice of an order id. The counter is incremented inside the order's own transaction.
CREATE TABLE IF NOT EXISTS "InvoiceCounter" (
    "period" TEXT NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "InvoiceCounter_pkey" PRIMARY KEY ("period")
);
