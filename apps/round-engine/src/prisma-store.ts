import { PrismaClient, type Round as PrismaRound, RoundStatus as PrismaRoundStatus } from "@prisma/client";
import { RoundStatus } from "@hilball/shared-types";
import type {
  CreateRoundInput,
  OutcomeProofRecord,
  RoundRecord,
  RoundStore,
} from "./store.js";

function mapStatus(status: PrismaRoundStatus): RoundStatus {
  return status as unknown as RoundStatus;
}

function toRecord(row: PrismaRound): RoundRecord {
  return {
    id: row.id,
    status: mapStatus(row.status),
    crashMultiplierBp: row.crashMultiplierBp,
    mathConfigVersion: row.mathConfigVersion,
    serverSeedHash: row.serverSeedHash,
    bettingOpenedAt: row.bettingOpenedAt,
    bettingClosedAt: row.bettingClosedAt,
    startedAt: row.startedAt,
    crashedAt: row.crashedAt,
    settledAt: row.settledAt,
    resultsAt: row.resultsAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Postgres-backed round store.
 * Outcome seed may be persisted early for crash recovery; public API must only
 * expose serverSeed when revealedAt is set.
 */
export class PrismaRoundStore implements RoundStore {
  constructor(private readonly prisma: PrismaClient) {}

  async createRoundWithProof(input: CreateRoundInput): Promise<RoundRecord> {
    const row = await this.prisma.round.create({
      data: {
        id: input.id,
        status: PrismaRoundStatus.BETTING_OPEN,
        mathConfigVersion: input.mathConfigVersion,
        serverSeedHash: input.serverSeedHash,
        bettingOpenedAt: input.bettingOpenedAt,
        proof: {
          create: {
            algorithm: input.algorithm ?? "hilball-crash-v1",
            mathConfigVersion: input.mathConfigVersion,
            serverSeedHash: input.serverSeedHash,
            serverSeed: input.serverSeed,
            crashMultiplierBp: input.crashMultiplierBp,
            revealedAt: null,
          },
        },
      },
    });
    return toRecord(row);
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
    const row = await this.prisma.round.update({
      where: { id },
      data: {
        ...(data.status !== undefined ? { status: data.status as PrismaRoundStatus } : {}),
        ...(data.crashMultiplierBp !== undefined
          ? { crashMultiplierBp: data.crashMultiplierBp }
          : {}),
        ...(data.bettingClosedAt !== undefined ? { bettingClosedAt: data.bettingClosedAt } : {}),
        ...(data.startedAt !== undefined ? { startedAt: data.startedAt } : {}),
        ...(data.crashedAt !== undefined ? { crashedAt: data.crashedAt } : {}),
        ...(data.settledAt !== undefined ? { settledAt: data.settledAt } : {}),
        ...(data.resultsAt !== undefined ? { resultsAt: data.resultsAt } : {}),
      },
    });
    return toRecord(row);
  }

  async revealProof(roundId: string, serverSeed: string, revealedAt: Date): Promise<OutcomeProofRecord> {
    const proof = await this.prisma.roundOutcomeProof.update({
      where: { roundId },
      data: { serverSeed, revealedAt },
    });
    return {
      id: proof.id,
      roundId: proof.roundId,
      algorithm: proof.algorithm,
      mathConfigVersion: proof.mathConfigVersion,
      serverSeedHash: proof.serverSeedHash,
      serverSeed: proof.serverSeed,
      crashMultiplierBp: proof.crashMultiplierBp,
      revealedAt: proof.revealedAt,
      createdAt: proof.createdAt,
    };
  }

  async getRound(id: string): Promise<RoundRecord | null> {
    const row = await this.prisma.round.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }
}
