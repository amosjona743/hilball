import type { Round, RoundOutcomeProof, RoundStatus as PrismaRoundStatus } from "@prisma/client";
import type { RoundOutcomeProofPublic, RoundPublic } from "@hilball/shared-types";
import { RoundStatus } from "@hilball/shared-types";

type RoundWithProof = Round & { proof: RoundOutcomeProof | null };

function mapStatus(status: PrismaRoundStatus): RoundStatus {
  return status as unknown as RoundStatus;
}

function iso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

/**
 * Public proof DTO. serverSeed is only exposed after revealedAt is set.
 */
export function toProofPublic(proof: RoundOutcomeProof | null): RoundOutcomeProofPublic | null {
  if (!proof) return null;
  const revealed = proof.revealedAt !== null;
  return {
    algorithm: proof.algorithm,
    mathConfigVersion: proof.mathConfigVersion,
    serverSeedHash: proof.serverSeedHash,
    serverSeed: revealed ? proof.serverSeed : null,
    crashMultiplierBp: revealed ? proof.crashMultiplierBp : null,
    revealedAt: iso(proof.revealedAt),
  };
}

export function toRoundPublic(round: RoundWithProof): RoundPublic {
  const status = mapStatus(round.status);
  const proof = toProofPublic(round.proof);
  // Hide crash multiplier until the round has crashed (commitment phase).
  const crashVisible =
    status === RoundStatus.CRASHED ||
    status === RoundStatus.SETTLEMENT ||
    status === RoundStatus.RESULTS ||
    status === RoundStatus.SETTLED;

  return {
    id: round.id,
    status,
    crashMultiplierBp: crashVisible ? round.crashMultiplierBp : null,
    mathConfigVersion: round.mathConfigVersion,
    bettingOpenedAt: iso(round.bettingOpenedAt),
    bettingClosedAt: iso(round.bettingClosedAt),
    startedAt: iso(round.startedAt),
    crashedAt: iso(round.crashedAt),
    settledAt: iso(round.settledAt),
    resultsAt: iso(round.resultsAt),
    createdAt: round.createdAt.toISOString(),
    proof: proof
      ? {
          ...proof,
          // Keep crash bp on proof only after reveal for history consistency.
          crashMultiplierBp: crashVisible ? proof.crashMultiplierBp : null,
          serverSeed: crashVisible ? proof.serverSeed : null,
        }
      : null,
  };
}
