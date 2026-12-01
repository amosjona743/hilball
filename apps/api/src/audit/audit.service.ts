import { Injectable } from "@nestjs/common";
import { AuditAction, type Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export type AuditListItem = {
  id: string;
  action: AuditAction;
  userId: string | null;
  entityType: string | null;
  entityId: string | null;
  payload: unknown;
  createdAt: string;
};

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async append(input: {
    action: AuditAction;
    userId?: string | null;
    entityType?: string | null;
    entityId?: string | null;
    payload?: Prisma.InputJsonValue;
  }): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        action: input.action,
        userId: input.userId ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        payload: input.payload ?? undefined,
      },
    });
  }

  async list(limit = 50, action?: AuditAction): Promise<AuditListItem[]> {
    const take = Math.min(Math.max(1, limit), 200);
    const rows = await this.prisma.auditLog.findMany({
      where: action ? { action } : undefined,
      orderBy: { createdAt: "desc" },
      take,
    });
    return rows.map((row) => ({
      id: row.id,
      action: row.action,
      userId: row.userId,
      entityType: row.entityType,
      entityId: row.entityId,
      payload: row.payload,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
