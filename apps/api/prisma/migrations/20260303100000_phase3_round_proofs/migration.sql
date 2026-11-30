-- Phase 3b: round math version columns + outcome proofs (uses new enum values).

ALTER TABLE "rounds" ADD COLUMN IF NOT EXISTS "mathConfigVersion" TEXT NOT NULL DEFAULT 'math-v1';
ALTER TABLE "rounds" ADD COLUMN IF NOT EXISTS "bettingOpenedAt" TIMESTAMP(3);
ALTER TABLE "rounds" ADD COLUMN IF NOT EXISTS "bettingClosedAt" TIMESTAMP(3);
ALTER TABLE "rounds" ADD COLUMN IF NOT EXISTS "resultsAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "round_outcome_proofs" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "algorithm" TEXT NOT NULL DEFAULT 'hilball-crash-v1',
    "mathConfigVersion" TEXT NOT NULL,
    "serverSeedHash" TEXT NOT NULL,
    "serverSeed" TEXT,
    "crashMultiplierBp" INTEGER NOT NULL,
    "revealedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "round_outcome_proofs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "round_outcome_proofs_roundId_key" ON "round_outcome_proofs"("roundId");
CREATE INDEX IF NOT EXISTS "round_outcome_proofs_mathConfigVersion_idx" ON "round_outcome_proofs"("mathConfigVersion");
CREATE INDEX IF NOT EXISTS "rounds_createdAt_idx" ON "rounds"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'round_outcome_proofs_roundId_fkey'
  ) THEN
    ALTER TABLE "round_outcome_proofs"
      ADD CONSTRAINT "round_outcome_proofs_roundId_fkey"
      FOREIGN KEY ("roundId") REFERENCES "rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "game_configs" ("id", "key", "value", "updatedAt", "createdAt")
VALUES (
  'cfg_math_v1',
  'mathConfig.math-v1',
  '{"version":"math-v1","houseEdgeBps":100,"rtpBps":9900,"minMultiplierBp":100,"maxMultiplierBp":1000000,"growthPerSecond":0.06,"algorithm":"hilball-crash-v1"}'::jsonb,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;

ALTER TABLE "rounds" ALTER COLUMN "status" SET DEFAULT 'BETTING_OPEN'::"RoundStatus";
