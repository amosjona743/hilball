import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { RoundStatus as PrismaRoundStatus } from "@prisma/client";
import { MATH_CONFIG_V1, rtpBps } from "@hilball/game-math";
import { LIVE_ROUND_STATUSES, type RoundPublic } from "@hilball/shared-types";
import { PrismaService } from "../prisma/prisma.service";
import { toRoundPublic } from "./rounds.mapper";

const LIVE = LIVE_ROUND_STATUSES as unknown as PrismaRoundStatus[];

@Injectable()
export class RoundsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrent(): Promise<RoundPublic | null> {
    const round = await this.prisma.round.findFirst({
      where: { status: { in: LIVE } },
      orderBy: { createdAt: "desc" },
      include: { proof: true },
    });
    return round ? toRoundPublic(round) : null;
  }

  async getHistory(limit = 20): Promise<RoundPublic[]> {
    const take = Math.min(Math.max(1, limit), 100);
    const rounds = await this.prisma.round.findMany({
      where: {
        status: {
          in: [PrismaRoundStatus.RESULTS, PrismaRoundStatus.SETTLED],
        },
        crashedAt: { not: null },
      },
      orderBy: { createdAt: "desc" },
      take,
      include: { proof: true },
    });
    return rounds.map(toRoundPublic);
  }

  async getById(id: string): Promise<RoundPublic> {
    const round = await this.prisma.round.findUnique({
      where: { id },
      include: { proof: true },
    });
    if (!round) {
      throw new HttpException({ error: "round_not_found" }, HttpStatus.NOT_FOUND);
    }
    return toRoundPublic(round);
  }

  getMathConfigPublic() {
    return {
      version: MATH_CONFIG_V1.version,
      algorithm: "hilball-crash-v1",
      houseEdgeBps: MATH_CONFIG_V1.houseEdgeBps,
      rtpBps: rtpBps(MATH_CONFIG_V1),
      minMultiplierBp: MATH_CONFIG_V1.minMultiplierBp,
      maxMultiplierBp: MATH_CONFIG_V1.maxMultiplierBp,
      growthPerSecond: MATH_CONFIG_V1.growthPerSecond,
      realMoneyEnabled: false as const,
    };
  }

  /** Place-bet stub — Phase 6 wires wallet holds. */
  placeBetStub() {
    throw new HttpException(
      {
        error: "betting_not_enabled",
        message: "Bet placement ships with wallet settlement (later phase). Real-money remains disabled.",
        realMoneyEnabled: false,
      },
      HttpStatus.NOT_IMPLEMENTED,
    );
  }

  /** Cash-out stub — Phase 6/8. */
  cashOutStub() {
    throw new HttpException(
      {
        error: "cashout_not_enabled",
        message: "Cash-out ships with live bet handling (later phase). Real-money remains disabled.",
        realMoneyEnabled: false,
      },
      HttpStatus.NOT_IMPLEMENTED,
    );
  }
}
