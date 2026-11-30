-- Phase 3a: add round lifecycle enum values (must commit before use).
ALTER TYPE "RoundStatus" ADD VALUE IF NOT EXISTS 'BETTING_OPEN';
ALTER TYPE "RoundStatus" ADD VALUE IF NOT EXISTS 'BETTING_CLOSED';
ALTER TYPE "RoundStatus" ADD VALUE IF NOT EXISTS 'SETTLEMENT';
ALTER TYPE "RoundStatus" ADD VALUE IF NOT EXISTS 'RESULTS';
