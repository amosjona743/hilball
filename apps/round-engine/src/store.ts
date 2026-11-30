import { RoundStatus } from "@hilball/shared-types";

export interface RoundRecord {
  id: string;
  status: RoundStatus;
  crashMultiplierBp: number | null;
  mathConfigVersion: string;
  serverSeedHash: string | null;
  bettingOpenedAt: Date | null;
  bettingClosedAt: Date | null;
  startedAt: Date | null;
  crashedAt: Date | null;
  settledAt: Date | null;
  resultsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OutcomeProofRecord {
  id: string;
  roundId: string;
  algorithm: string;
  mathConfigVersion: string;
  serverSeedHash: string;
  serverSeed: string | null;
  crashMultiplierBp: number;
  revealedAt: Date | null;
  createdAt: Date;
}

export interface CreateRoundInput {
  id: string;
  mathConfigVersion: string;
  serverSeedHash: string;
  crashMultiplierBp: number;
  serverSeed: string;
  bettingOpenedAt: Date;
  algorithm?: string;
}

export interface RoundStore {
  createRoundWithProof(input: CreateRoundInput): Promise<RoundRecord>;
  updateRound(
    id: string,
    data: Partial<{
      status: RoundStatus;
      crashMultiplierBp: number | null;
      bettingClosedAt: Date | null;
      startedAt: Date | null;
      crashedAt: Date | null;
      settledAt: Date | null;
      resultsAt: Date | null;
    }>,
  ): Promise<RoundRecord>;
  revealProof(roundId: string, serverSeed: string, revealedAt: Date): Promise<OutcomeProofRecord>;
  getRound(id: string): Promise<RoundRecord | null>;
}

function nowStamp(): Date {
  return new Date();
}

/** In-memory store for unit tests (no Postgres required). */
export class InMemoryRoundStore implements RoundStore {
  rounds = new Map<string, RoundRecord>();
  proofs = new Map<string, OutcomeProofRecord>();

  async createRoundWithProof(input: CreateRoundInput): Promise<RoundRecord> {
    const createdAt = nowStamp();
    const round: RoundRecord = {
      id: input.id,
      status: RoundStatus.BETTING_OPEN,
      crashMultiplierBp: null,
      mathConfigVersion: input.mathConfigVersion,
      serverSeedHash: input.serverSeedHash,
      bettingOpenedAt: input.bettingOpenedAt,
      bettingClosedAt: null,
      startedAt: null,
      crashedAt: null,
      settledAt: null,
      resultsAt: null,
      createdAt,
      updatedAt: createdAt,
    };
    this.rounds.set(round.id, round);
    this.proofs.set(round.id, {
      id: `proof_${round.id}`,
      roundId: round.id,
      algorithm: input.algorithm ?? "hilball-crash-v1",
      mathConfigVersion: input.mathConfigVersion,
      serverSeedHash: input.serverSeedHash,
      serverSeed: null,
      crashMultiplierBp: input.crashMultiplierBp,
      revealedAt: null,
      createdAt,
    });
    return { ...round };
  }

  async updateRound(
    id: string,
    data: Partial<{
      status: RoundStatus;
      crashMultiplierBp: number | null;
      bettingClosedAt: Date | null;
      startedAt: Date | null;
      crashedAt: Date | null;
      settledAt: Date | null;
      resultsAt: Date | null;
    }>,
  ): Promise<RoundRecord> {
    const existing = this.rounds.get(id);
    if (!existing) throw new Error(`round not found: ${id}`);
    const updated: RoundRecord = { ...existing, ...data, updatedAt: nowStamp() };
    this.rounds.set(id, updated);
    return { ...updated };
  }

  async revealProof(roundId: string, serverSeed: string, revealedAt: Date): Promise<OutcomeProofRecord> {
    const proof = this.proofs.get(roundId);
    if (!proof) throw new Error(`proof not found: ${roundId}`);
    const updated = { ...proof, serverSeed, revealedAt };
    this.proofs.set(roundId, updated);
    return { ...updated };
  }

  async getRound(id: string): Promise<RoundRecord | null> {
    const round = this.rounds.get(id);
    return round ? { ...round } : null;
  }
}
