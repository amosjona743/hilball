import { Injectable } from "@nestjs/common";
import type { HealthStatus } from "@hilball/shared-types";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthStatus> {
    let dbOk = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbOk = true;
    } catch {
      dbOk = false;
    }

    return {
      status: dbOk ? "ok" : "degraded",
      service: "api",
      timestamp: new Date().toISOString(),
      details: {
        database: dbOk ? "up" : "down",
        realMoneyEnabled: false,
        paymentsEnabled: false,
        demoPlayEnabled: true,
      },
    };
  }
}
