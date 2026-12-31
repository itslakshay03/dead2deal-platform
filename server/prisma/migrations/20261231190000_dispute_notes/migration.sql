-- Notes an admin writes on a dispute.
--
-- The admin screen kept these in the browser, so a note vanished on refresh and no other admin
-- ever saw it. A note is a record of a decision in progress: it belongs in the database.
CREATE TABLE IF NOT EXISTS "DisputeNote" (
    "id"        TEXT NOT NULL,
    "disputeId" TEXT NOT NULL,
    "authorId"  TEXT NOT NULL,
    "body"      TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DisputeNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DisputeNote_disputeId_idx" ON "DisputeNote"("disputeId");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'DisputeNote_disputeId_fkey'
    ) THEN
        ALTER TABLE "DisputeNote"
            ADD CONSTRAINT "DisputeNote_disputeId_fkey"
            FOREIGN KEY ("disputeId") REFERENCES "Dispute"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
