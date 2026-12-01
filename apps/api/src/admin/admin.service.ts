import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { loadConfig } from "@hilball/configuration";
import {
  createAdminAccessToken,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@hilball/security";
import {
  ADMIN_ROLE_PERMISSIONS,
  AdminRole,
  GGR_DEFINITION,
  ROUNDS_PAUSED_CONFIG_KEY,
  type AdminAuthSessionResponse,
  type AdminFinanceReport,
  type AdminOverviewStats,
  type PublicAdminUser,
  type RoundPublic,
  type RoundsPauseState,
} from "@hilball/shared-types";
import {
  validateAdminKycUpdateInput,
  validateAdminLoginInput,
  validateAdminSupportTicketUpdateInput,
  validateRoundsPauseInput,
} from "@hilball/validation";
import {
  AuditAction,
  AdminRole as PrismaAdminRole,
  KycStatus,
  SupportTicketCategory,
  SupportTicketStatus,
  WalletMode,
} from "@prisma/client";
import { AccountsService } from "../accounts/accounts.service";
import { AuditService } from "../audit/audit.service";
import { HealthService } from "../health/health.service";
import { LedgerService } from "../ledger/ledger.service";
import { PrismaService } from "../prisma/prisma.service";
import { toRoundPublic } from "../rounds/rounds.mapper";
import { SettlementContractsService } from "../settlement/settlement.contracts";
import { SupportService } from "../support/support.service";
import type { AdminRequestMeta } from "./admin.types";

@Injectable()
export class AdminService implements OnModuleInit {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountsService,
    private readonly audit: AuditService,
    private readonly ledger: LedgerService,
    private readonly support: SupportService,
    private readonly settlement: SettlementContractsService,
    private readonly health: HealthService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.bootstrapAdminIfNeeded();
  }

  async login(raw: unknown, meta: AdminRequestMeta = {}): Promise<AdminAuthSessionResponse> {
    const parsed = validateAdminLoginInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const admin = await this.prisma.adminUser.findUnique({ where: { email: parsed.value.email } });
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException("Invalid email or password");
    }
    const ok = await verifyPassword(parsed.value.password, admin.passwordHash);
    if (!ok) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.createSession(admin, meta, AuditAction.ADMIN_LOGIN);
  }

  async logout(sessionId: string, adminUserId: string): Promise<{ ok: true }> {
    const session = await this.prisma.adminSession.findFirst({
      where: { id: sessionId, adminUserId, revokedAt: null },
    });
    if (session) {
      await this.prisma.adminSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      await this.audit.append({
        action: AuditAction.ADMIN_LOGOUT,
        entityType: "admin_session",
        entityId: session.id,
        payload: { adminUserId },
      });
    }
    return { ok: true };
  }

  async me(adminUserId: string): Promise<PublicAdminUser> {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminUserId } });
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException("Admin not found");
    }
    return toPublicAdmin(admin);
  }

  async getOverview(): Promise<AdminOverviewStats> {
    const pause = await this.getPauseState();
    const [userCount, demoWalletCount, realWalletCount, openBetCount, roundCount, openSupportTicketCount, pendingKycCount] =
      await Promise.all([
        this.accounts.countUsers(),
        this.ledger.countDemoWallets(),
        this.ledger.countRealWallets(),
        this.ledger.countOpenBets(),
        this.prisma.round.count(),
        this.support.countOpen(),
        this.accounts.countPendingKyc(),
      ]);

    return {
      realMoneyEnabled: false,
      paymentsEnabled: false,
      userCount,
      demoWalletCount,
      realWalletCount,
      openBetCount,
      roundCount,
      openSupportTicketCount,
      pendingKycCount,
      roundsPaused: pause.paused,
    };
  }

  async listRounds(limit = 50): Promise<RoundPublic[]> {
    const take = Math.min(Math.max(1, limit), 100);
    const rounds = await this.prisma.round.findMany({
      orderBy: { createdAt: "desc" },
      take,
      include: { proof: true },
    });
    return rounds.map(toRoundPublic);
  }

  async getPauseState(): Promise<RoundsPauseState> {
    const row = await this.prisma.gameConfig.findUnique({
      where: { key: ROUNDS_PAUSED_CONFIG_KEY },
    });
    return parsePauseState(row?.value ?? null, row?.updatedAt ?? null);
  }

  async setPauseState(adminUserId: string, raw: unknown): Promise<RoundsPauseState> {
    const parsed = validateRoundsPauseInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const now = new Date();
    const value = {
      paused: parsed.value.paused,
      updatedAt: now.toISOString(),
      updatedByAdminId: adminUserId,
      reason: parsed.value.reason ?? null,
    };

    await this.prisma.gameConfig.upsert({
      where: { key: ROUNDS_PAUSED_CONFIG_KEY },
      create: { key: ROUNDS_PAUSED_CONFIG_KEY, value },
      update: { value },
    });

    await this.audit.append({
      action: parsed.value.paused ? AuditAction.ROUNDS_PAUSED : AuditAction.ROUNDS_RESUMED,
      entityType: "game_config",
      entityId: ROUNDS_PAUSED_CONFIG_KEY,
      payload: value,
    });

    return {
      paused: value.paused,
      updatedAt: value.updatedAt,
      updatedByAdminId: value.updatedByAdminId,
      reason: value.reason,
    };
  }

  /**
   * Finance read: DEMO-only aggregates. Real-money wallets are never summarized as live.
   */
  async getFinanceSummary() {
    const demoWallets = await this.prisma.wallet.findMany({
      where: { mode: WalletMode.DEMO },
      select: { availableMinor: true, heldMinor: true, currency: true },
    });

    const byCurrency = new Map<
      string,
      { currency: string; walletCount: number; availableMinor: number; heldMinor: number }
    >();
    for (const w of demoWallets) {
      const cur = byCurrency.get(w.currency) ?? {
        currency: w.currency,
        walletCount: 0,
        availableMinor: 0,
        heldMinor: 0,
      };
      cur.walletCount += 1;
      cur.availableMinor += w.availableMinor;
      cur.heldMinor += w.heldMinor;
      byCurrency.set(w.currency, cur);
    }

    const recentLedger = await this.prisma.ledgerEntry.findMany({
      where: { wallet: { mode: WalletMode.DEMO } },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        type: true,
        amountMinor: true,
        balanceAfterMinor: true,
        createdAt: true,
        wallet: { select: { currency: true, mode: true } },
      },
    });

    const realWalletCount = await this.prisma.wallet.count({ where: { mode: WalletMode.REAL } });
    const report = await this.ledger.getFinanceReport();

    return {
      realMoneyEnabled: false as const,
      paymentsEnabled: false as const,
      note: "Finance read is DEMO-only. Real-money wallets are not operational.",
      ggrDefinition: GGR_DEFINITION,
      demoTotals: [...byCurrency.values()],
      realWalletCount,
      report,
      recentDemoLedger: recentLedger.map((e) => ({
        id: e.id,
        type: e.type,
        amountMinor: e.amountMinor,
        balanceAfterMinor: e.balanceAfterMinor,
        currency: e.wallet.currency,
        walletMode: e.wallet.mode,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  async getFinanceReport(): Promise<AdminFinanceReport> {
    return this.ledger.getFinanceReport();
  }

  async listComplianceSnapshot(limit = 50) {
    const take = Math.min(Math.max(1, limit), 100);
    const rows = await this.prisma.responsibleGamingSettings.findMany({
      orderBy: { updatedAt: "desc" },
      take,
      include: {
        user: { select: { id: true, email: true, isDemoAccount: true } },
      },
    });
    const now = Date.now();
    return rows.map((row) => ({
      userId: row.userId,
      email: row.user.email,
      isDemoAccount: row.user.isDemoAccount,
      selfExclusionStatus: row.selfExclusionStatus,
      coolOffUntil: row.coolOffUntil?.toISOString() ?? null,
      selfExcludedUntil: row.selfExcludedUntil?.toISOString() ?? null,
      playBlocked:
        Boolean(row.coolOffUntil && row.coolOffUntil.getTime() > now) ||
        Boolean(row.selfExcludedUntil && row.selfExcludedUntil.getTime() > now),
      dailyLossLimitMinor: row.dailyLossLimitMinor,
      weeklyLossLimitMinor: row.weeklyLossLimitMinor,
      monthlyLossLimitMinor: row.monthlyLossLimitMinor,
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  listUsers(limit?: number) {
    return this.accounts.listUsers(limit);
  }

  getUser(userId: string) {
    return this.accounts.getUser(userId);
  }

  listKyc(limit?: number, status?: string) {
    const parsed =
      status && Object.values(KycStatus).includes(status as KycStatus)
        ? (status as KycStatus)
        : undefined;
    return this.accounts.listKyc(limit, parsed);
  }

  async updateKyc(adminUserId: string, userId: string, raw: unknown) {
    const parsed = validateAdminKycUpdateInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }
    const result = await this.accounts.updateKycStatus(userId, {
      status: parsed.value.status as KycStatus,
      notes: parsed.value.notes,
    });
    await this.audit.append({
      action: AuditAction.KYC_STATUS_UPDATED,
      entityType: "user",
      entityId: userId,
      payload: {
        adminUserId,
        status: parsed.value.status,
        notes: parsed.value.notes ?? null,
        realMoneyEnabled: false,
        note: "KYC status notes do not enable real-money play or payments.",
      },
    });
    return result;
  }

  listWallets(limit?: number) {
    return this.ledger.listWallets(limit);
  }

  listLedger(limit?: number) {
    return this.ledger.listLedgerEntries(limit);
  }

  listDepositWithdrawalRecords(limit?: number) {
    return this.ledger.listDepositWithdrawalRecords(limit);
  }

  listBets(limit?: number) {
    return this.ledger.listBets(limit);
  }

  listSupportTickets(limit?: number, status?: string) {
    const parsed =
      status && Object.values(SupportTicketStatus).includes(status as SupportTicketStatus)
        ? (status as SupportTicketStatus)
        : undefined;
    return this.support.listTickets(limit, parsed);
  }

  getSupportTicket(ticketId: string) {
    return this.support.getTicket(ticketId);
  }

  async updateSupportTicket(adminUserId: string, ticketId: string, raw: unknown) {
    const parsed = validateAdminSupportTicketUpdateInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }
    return this.support.updateTicketByAdmin(ticketId, adminUserId, {
      status: parsed.value.status as SupportTicketStatus | undefined,
      assignedAdminId: parsed.value.assignedAdminId,
      replyBody: parsed.value.replyBody,
    });
  }

  /** Seed helper for empty support queues in non-production — creates a ticket for an existing user. */
  async createSupportTicketForUser(
    userId: string,
    input: { subject: string; category: SupportTicketCategory; body: string },
  ) {
    return this.support.createTicketForUser(userId, input);
  }

  listAudit(limit?: number, action?: string) {
    const parsed =
      action && Object.values(AuditAction).includes(action as AuditAction)
        ? (action as AuditAction)
        : undefined;
    return this.audit.list(limit, parsed);
  }

  async getHealth() {
    const base = await this.health.check();
    return {
      ...base,
      contracts: {
        ledger: this.ledger.getContract(),
        roundTiming: this.settlement.getRoundTimingContract(),
        settlement: this.settlement.getSettlementContract(),
        adminOutcomeMutation: this.settlement.assertAdminCannotMutateOutcomes(),
      },
    };
  }

  async getSettings() {
    const pause = await this.getPauseState();
    return {
      realMoneyEnabled: false as const,
      paymentsEnabled: false as const,
      demoPlayEnabled: true as const,
      roundsPaused: pause,
      authorizedKeys: ["rounds.paused"] as const,
      forbidden: {
        pickWinners: false,
        alterActiveRoundResults: false,
        silentBalanceMutation: false,
      },
      note: "Only authorized operational settings are editable. Crash outcomes and balances cannot be silently changed from admin.",
      contracts: {
        roundTiming: this.settlement.getRoundTimingContract(),
        settlement: this.settlement.getSettlementContract(),
        ledger: this.ledger.getContract(),
      },
    };
  }

  /**
   * Authorized settings write — currently only rounds.paused (delegates to setPauseState).
   * Rejects any attempt to write crash outcomes or balance adjustments.
   */
  async updateSettings(adminUserId: string, raw: unknown) {
    if (!raw || typeof raw !== "object") {
      throw new BadRequestException({ message: "Validation failed", errors: ["body must be an object"] });
    }
    const body = raw as Record<string, unknown>;
    if (body.crashMultiplierBp !== undefined || body.serverSeed !== undefined) {
      throw new BadRequestException({
        message: "Forbidden setting",
        errors: ["Admins cannot alter round outcomes or seeds"],
      });
    }
    if (body.balanceAdjustment !== undefined || body.availableMinor !== undefined) {
      throw new BadRequestException({
        message: "Forbidden setting",
        errors: ["Admins cannot silently mutate balances"],
      });
    }
    if (body.roundsPaused === undefined || typeof body.roundsPaused !== "object") {
      throw new BadRequestException({
        message: "Validation failed",
        errors: ["Only roundsPaused is an authorized writable setting"],
      });
    }
    const pause = await this.setPauseState(adminUserId, body.roundsPaused);
    await this.audit.append({
      action: AuditAction.SETTINGS_UPDATED,
      entityType: "game_config",
      entityId: ROUNDS_PAUSED_CONFIG_KEY,
      payload: {
        adminUserId,
        roundsPaused: {
          paused: pause.paused,
          updatedAt: pause.updatedAt,
          updatedByAdminId: pause.updatedByAdminId,
          reason: pause.reason,
        },
      },
    });
    return this.getSettings();
  }

  private async bootstrapAdminIfNeeded(): Promise<void> {
    const config = loadConfig();
    if (!config.adminBootstrapEmail || !config.adminBootstrapPassword) {
      return;
    }
    if (config.nodeEnv === "production") {
      this.logger.warn(
        "ADMIN_BOOTSTRAP_* is set in production — refusing automatic bootstrap; create admins out-of-band.",
      );
      return;
    }

    const count = await this.prisma.adminUser.count();
    if (count > 0) return;

    const passwordHash = await hashPassword(config.adminBootstrapPassword);
    const email = config.adminBootstrapEmail.trim().toLowerCase();
    await this.prisma.adminUser.create({
      data: {
        email,
        passwordHash,
        displayName: "Bootstrap Admin",
        role: PrismaAdminRole.SUPER_ADMIN,
      },
    });
    this.logger.log(`Bootstrapped SUPER_ADMIN admin user for ${email}`);
  }

  private async createSession(
    admin: {
      id: string;
      email: string;
      displayName: string | null;
      role: PrismaAdminRole;
      createdAt: Date;
    },
    meta: AdminRequestMeta,
    auditAction: AuditAction,
  ): Promise<AdminAuthSessionResponse> {
    const refreshToken = generateOpaqueToken();
    const { sessionTtlDays, jwtAccessSecret } = loadConfig();
    const expiresAt = new Date(Date.now() + sessionTtlDays * 24 * 60 * 60 * 1000);
    const session = await this.prisma.adminSession.create({
      data: {
        adminUserId: admin.id,
        refreshTokenHash: hashToken(refreshToken),
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt,
      },
    });

    await this.audit.append({
      action: auditAction,
      entityType: "admin_session",
      entityId: session.id,
      payload: { adminUserId: admin.id, role: admin.role },
    });

    const role = admin.role as AdminRole;
    const { token, expiresAt: accessExpires } = createAdminAccessToken(
      {
        sub: admin.id,
        email: admin.email,
        sid: session.id,
        role,
      },
      jwtAccessSecret,
    );

    return {
      admin: toPublicAdmin(admin),
      tokens: {
        accessToken: token,
        refreshToken,
        accessTokenExpiresAt: accessExpires.toISOString(),
        tokenType: "Bearer",
      },
    };
  }
}

function toPublicAdmin(admin: {
  id: string;
  email: string;
  displayName: string | null;
  role: PrismaAdminRole | AdminRole;
  createdAt: Date;
}): PublicAdminUser {
  const role = admin.role as AdminRole;
  return {
    id: admin.id,
    email: admin.email,
    displayName: admin.displayName,
    role,
    permissions: ADMIN_ROLE_PERMISSIONS[role],
    createdAt: admin.createdAt.toISOString(),
  };
}

function parsePauseState(value: unknown, updatedAt: Date | null): RoundsPauseState {
  if (!value || typeof value !== "object") {
    return {
      paused: false,
      updatedAt: updatedAt ? updatedAt.toISOString() : null,
      updatedByAdminId: null,
      reason: null,
    };
  }
  const obj = value as Record<string, unknown>;
  return {
    paused: obj.paused === true,
    updatedAt:
      typeof obj.updatedAt === "string"
        ? obj.updatedAt
        : updatedAt
          ? updatedAt.toISOString()
          : null,
    updatedByAdminId: typeof obj.updatedByAdminId === "string" ? obj.updatedByAdminId : null,
    reason: typeof obj.reason === "string" ? obj.reason : null,
  };
}
