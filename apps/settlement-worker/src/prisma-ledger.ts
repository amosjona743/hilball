/**
 * Postgres-backed ledger store (Prisma).
 * Enforces idempotency via ledger_entries.idempotencyKey uniqueness.
 * Demo wallets only — REAL mode is rejected.
 */

import {
  LedgerEntryType as PrismaLedgerEntryType,
  Prisma,
  PrismaClient,
  WalletMode as PrismaWalletMode,
} from "@prisma/client";
import { LedgerEntryType, WalletMode, toMinorUnits } from "@hilball/shared-types";
import {
  assertDemoOnly,
  type JournalPosting,
  type LedgerPostResult,
  type LedgerStore,
  type PostedLedgerEntry,
  type WalletBalance,
} from "@hilball/wallet-ledger";

function mapMode(mode: PrismaWalletMode): WalletMode {
  return mode === PrismaWalletMode.DEMO ? WalletMode.DEMO : WalletMode.REAL;
}

function mapType(type: LedgerEntryType): PrismaLedgerEntryType {
  return type as unknown as PrismaLedgerEntryType;
}

function toBalance(row: {
  id: string;
  mode: PrismaWalletMode;
  availableMinor: number;
  heldMinor: number;
  currency: string;
}): WalletBalance {
  const mode = mapMode(row.mode);
  assertDemoOnly(mode);
  return {
    walletId: row.id,
    mode,
    availableMinor: toMinorUnits(row.availableMinor),
    heldMinor: toMinorUnits(row.heldMinor),
    currency: row.currency,
  };
}

function resultFromRow(
  wallet: WalletBalance,
  entry: {
    id: string;
    type: PrismaLedgerEntryType;
    amountMinor: number;
    balanceAfterMinor: number;
    idempotencyKey: string;
    referenceType: string | null;
    referenceId: string | null;
    metadata: Prisma.JsonValue;
    createdAt: Date;
  },
  posting: JournalPosting,
  houseMinor: number,
  created: boolean,
): LedgerPostResult {
  const meta =
    entry.metadata && typeof entry.metadata === "object" && !Array.isArray(entry.metadata)
      ? (entry.metadata as Record<string, unknown>)
      : undefined;
  const heldAfter =
    typeof meta?.heldAfterMinor === "number"
      ? toMinorUnits(meta.heldAfterMinor)
      : wallet.heldMinor;

  const posted: PostedLedgerEntry = {
    id: entry.id,
    walletId: wallet.walletId,
    type: entry.type as unknown as LedgerEntryType,
    amountMinor: toMinorUnits(entry.amountMinor),
    balanceAfterMinor: toMinorUnits(entry.balanceAfterMinor),
    heldAfterMinor: heldAfter,
    idempotencyKey: entry.idempotencyKey,
    referenceType: entry.referenceType ?? undefined,
    referenceId: entry.referenceId ?? undefined,
    metadata: meta,
    createdAt: entry.createdAt,
  };

  return {
    created,
    balance: {
      ...wallet,
      availableMinor: posted.balanceAfterMinor,
      heldMinor: heldAfter,
    },
    entry: posted,
    posting,
    houseMinor: toMinorUnits(houseMinor),
  };
}

export class PrismaLedgerStore implements LedgerStore {
  constructor(private readonly prisma: PrismaClient) {}

  async getWallet(walletId: string): Promise<WalletBalance | null> {
    const row = await this.prisma.wallet.findUnique({ where: { id: walletId } });
    if (!row) return null;
    return toBalance(row);
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<LedgerPostResult | null> {
    const entry = await this.prisma.ledgerEntry.findUnique({ where: { idempotencyKey } });
    if (!entry) return null;
    const wallet = await this.getWallet(entry.walletId);
    if (!wallet) return null;
    const meta =
      entry.metadata && typeof entry.metadata === "object" && !Array.isArray(entry.metadata)
        ? (entry.metadata as Record<string, unknown>)
        : {};
    const posting = (meta.journalPosting as JournalPosting | undefined) ?? {
      type: entry.type as unknown as LedgerEntryType,
      idempotencyKey: entry.idempotencyKey,
      lines: Array.isArray(meta.journalLines) ? (meta.journalLines as JournalPosting["lines"]) : [],
      referenceType: entry.referenceType ?? undefined,
      referenceId: entry.referenceId ?? undefined,
      metadata: meta,
    };
    return resultFromRow(wallet, entry, posting, 0, false);
  }

  async commitNew(input: {
    walletId: string;
    nextBalance: WalletBalance;
    posting: JournalPosting;
    entry: Omit<PostedLedgerEntry, "id" | "createdAt"> & { id?: string; createdAt?: Date };
    houseMinor: import("@hilball/shared-types").MinorUnits;
  }): Promise<LedgerPostResult> {
    try {
      const committed = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.ledgerEntry.findUnique({
          where: { idempotencyKey: input.posting.idempotencyKey },
        });
        if (existing) {
          const walletRow = await tx.wallet.findUniqueOrThrow({ where: { id: input.walletId } });
          return { kind: "existing" as const, entry: existing, walletRow };
        }

        const walletRow = await tx.wallet.findUniqueOrThrow({ where: { id: input.walletId } });
        if (walletRow.mode !== PrismaWalletMode.DEMO) {
          throw new Error("Real-money wallets are disabled");
        }

        const updated = await tx.wallet.update({
          where: { id: input.walletId },
          data: {
            availableMinor: input.nextBalance.availableMinor,
            heldMinor: input.nextBalance.heldMinor,
          },
        });

        const entry = await tx.ledgerEntry.create({
          data: {
            walletId: input.walletId,
            type: mapType(input.posting.type),
            amountMinor: input.entry.amountMinor,
            balanceAfterMinor: input.entry.balanceAfterMinor,
            idempotencyKey: input.posting.idempotencyKey,
            referenceType: input.posting.referenceType,
            referenceId: input.posting.referenceId,
            metadata: {
              ...input.entry.metadata,
              heldAfterMinor: input.nextBalance.heldMinor,
              journalLines: input.posting.lines,
              journalPosting: input.posting,
              houseMinor: input.houseMinor,
              realMoneyEnabled: false,
            } as unknown as Prisma.InputJsonValue,
          },
        });

        return { kind: "created" as const, entry, walletRow: updated };
      });

      const balance = toBalance(committed.walletRow);
      return resultFromRow(
        balance,
        committed.entry,
        input.posting,
        input.houseMinor,
        committed.kind === "created",
      );
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const again = await this.findByIdempotencyKey(input.posting.idempotencyKey);
        if (again) return again;
      }
      throw err;
    }
  }
}
