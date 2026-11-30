import { BadRequestException, Injectable } from "@nestjs/common";
import {
  SelfExclusionStatus,
  type ResponsibleGamingPublic,
} from "@hilball/shared-types";
import {
  validateResponsibleGamingLimitsInput,
  validateSelfExclusionInput,
} from "@hilball/validation";
import { AuditAction, SelfExclusionStatus as PrismaSelfExclusion } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class RgService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(userId: string): Promise<ResponsibleGamingPublic> {
    const row = await this.ensureSettings(userId);
    return toPublic(row, new Date());
  }

  async updateLimits(userId: string, raw: unknown): Promise<ResponsibleGamingPublic> {
    const parsed = validateResponsibleGamingLimitsInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const data: Record<string, number | null> = {};
    if (parsed.value.dailyLossLimitMinor !== undefined) {
      data.dailyLossLimitMinor = parsed.value.dailyLossLimitMinor;
    }
    if (parsed.value.weeklyLossLimitMinor !== undefined) {
      data.weeklyLossLimitMinor = parsed.value.weeklyLossLimitMinor;
    }
    if (parsed.value.monthlyLossLimitMinor !== undefined) {
      data.monthlyLossLimitMinor = parsed.value.monthlyLossLimitMinor;
    }
    if (parsed.value.sessionLimitMinutes !== undefined) {
      data.sessionLimitMinutes = parsed.value.sessionLimitMinutes;
    }

    await this.ensureSettings(userId);
    const updated = await this.prisma.responsibleGamingSettings.update({
      where: { userId },
      data,
    });

    await this.prisma.auditLog.create({
      data: {
        action: AuditAction.RG_LIMITS_UPDATED,
        userId,
        entityType: "responsible_gaming_settings",
        entityId: updated.id,
        payload: data,
      },
    });

    return toPublic(updated, new Date());
  }

  async applySelfExclusion(userId: string, raw: unknown): Promise<ResponsibleGamingPublic> {
    const parsed = validateSelfExclusionInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const existing = await this.ensureSettings(userId);
    const now = new Date();
    const current = toPublic(existing, now);

    if (parsed.value.action === "clear_cool_off") {
      if (current.selfExclusionStatus === SelfExclusionStatus.SELF_EXCLUDED && current.playBlocked) {
        throw new BadRequestException("Active self-exclusion cannot be cleared early");
      }
      if (
        current.selfExclusionStatus === SelfExclusionStatus.COOL_OFF &&
        current.playBlocked
      ) {
        throw new BadRequestException("Active cool-off cannot be cleared early");
      }
      const cleared = await this.prisma.responsibleGamingSettings.update({
        where: { userId },
        data: {
          coolOffUntil: null,
          selfExclusionStatus: PrismaSelfExclusion.NONE,
        },
      });
      await this.prisma.auditLog.create({
        data: {
          action: AuditAction.SELF_EXCLUSION_SET,
          userId,
          entityType: "responsible_gaming_settings",
          entityId: cleared.id,
          payload: { action: "clear_cool_off" },
        },
      });
      return toPublic(cleared, now);
    }

    if (current.playBlocked && current.selfExclusionStatus === SelfExclusionStatus.SELF_EXCLUDED) {
      throw new BadRequestException("Already self-excluded; wait until the period ends");
    }

    const durationValue = parsed.value.durationValue!;
    if (parsed.value.action === "cool_off") {
      const coolOffUntil = new Date(now.getTime() + durationValue * 60 * 60 * 1000);
      const updated = await this.prisma.responsibleGamingSettings.update({
        where: { userId },
        data: {
          coolOffUntil,
          selfExclusionStatus: PrismaSelfExclusion.COOL_OFF,
        },
      });
      await this.prisma.auditLog.create({
        data: {
          action: AuditAction.SELF_EXCLUSION_SET,
          userId,
          entityType: "responsible_gaming_settings",
          entityId: updated.id,
          payload: { action: "cool_off", hours: durationValue, coolOffUntil: coolOffUntil.toISOString() },
        },
      });
      return toPublic(updated, now);
    }

    // self_exclude
    const selfExcludedUntil = new Date(now.getTime() + durationValue * 24 * 60 * 60 * 1000);
    const updated = await this.prisma.responsibleGamingSettings.update({
      where: { userId },
      data: {
        selfExcludedUntil,
        coolOffUntil: null,
        selfExclusionStatus: PrismaSelfExclusion.SELF_EXCLUDED,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        action: AuditAction.SELF_EXCLUSION_SET,
        userId,
        entityType: "responsible_gaming_settings",
        entityId: updated.id,
        payload: {
          action: "self_exclude",
          days: durationValue,
          selfExcludedUntil: selfExcludedUntil.toISOString(),
        },
      },
    });
    return toPublic(updated, now);
  }

  /** Used by betting paths later — exported for unit tests / guards. */
  async isPlayBlocked(userId: string, now = new Date()): Promise<boolean> {
    const row = await this.ensureSettings(userId);
    return toPublic(row, now).playBlocked;
  }

  private async ensureSettings(userId: string) {
    const existing = await this.prisma.responsibleGamingSettings.findUnique({ where: { userId } });
    if (existing) return existing;
    return this.prisma.responsibleGamingSettings.create({
      data: { userId },
    });
  }
}

type RgRow = {
  dailyLossLimitMinor: number | null;
  weeklyLossLimitMinor: number | null;
  monthlyLossLimitMinor: number | null;
  sessionLimitMinutes: number | null;
  coolOffUntil: Date | null;
  selfExcludedUntil: Date | null;
  selfExclusionStatus: PrismaSelfExclusion;
  updatedAt: Date;
};

export function toPublic(row: RgRow, now: Date): ResponsibleGamingPublic {
  const coolActive = Boolean(row.coolOffUntil && row.coolOffUntil.getTime() > now.getTime());
  const excludeActive = Boolean(
    row.selfExcludedUntil && row.selfExcludedUntil.getTime() > now.getTime(),
  );

  let status: SelfExclusionStatus = SelfExclusionStatus.NONE;
  if (excludeActive || row.selfExclusionStatus === PrismaSelfExclusion.SELF_EXCLUDED) {
    status = excludeActive ? SelfExclusionStatus.SELF_EXCLUDED : SelfExclusionStatus.NONE;
  } else if (coolActive || row.selfExclusionStatus === PrismaSelfExclusion.COOL_OFF) {
    status = coolActive ? SelfExclusionStatus.COOL_OFF : SelfExclusionStatus.NONE;
  }

  return {
    dailyLossLimitMinor: row.dailyLossLimitMinor,
    weeklyLossLimitMinor: row.weeklyLossLimitMinor,
    monthlyLossLimitMinor: row.monthlyLossLimitMinor,
    sessionLimitMinutes: row.sessionLimitMinutes,
    coolOffUntil: row.coolOffUntil ? row.coolOffUntil.toISOString() : null,
    selfExcludedUntil: row.selfExcludedUntil ? row.selfExcludedUntil.toISOString() : null,
    selfExclusionStatus: status,
    playBlocked: coolActive || excludeActive,
    updatedAt: row.updatedAt.toISOString(),
  };
}
