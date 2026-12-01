import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import { loadConfig } from "@hilball/configuration";
import {
  createAccessToken,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@hilball/security";
import type { AuthSessionResponse, PublicUser } from "@hilball/shared-types";
import {
  validateEmailVerifyConfirmInput,
  validateLoginInput,
  validatePasswordResetConfirmInput,
  validatePasswordResetRequestInput,
  validateRegisterInput,
} from "@hilball/validation";
import {
  AuditAction,
  KycStatus,
  LedgerEntryType,
  VerificationPurpose,
  WalletMode,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { EMAIL_PROVIDER, type EmailProvider } from "../notifications/email.provider";
import type { RequestMeta } from "./auth.types";

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_PROVIDER) private readonly email: EmailProvider,
  ) {}

  async register(raw: unknown, meta: RequestMeta = {}): Promise<AuthSessionResponse> {
    const parsed = validateRegisterInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }
    const input = parsed.value;

    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists");
    }

    const passwordHash = await hashPassword(input.password);
    const welcomeCredits = 10_000;
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        displayName: input.displayName ?? null,
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
        jurisdiction: input.jurisdiction ?? null,
        isDemoAccount: true,
        kycStatus: KycStatus.NOT_REQUIRED_DEMO,
        wallets: {
          create: {
            mode: WalletMode.DEMO,
            currency: "USD",
            // FREE DEMO starting virtual credits (integer minor units).
            availableMinor: welcomeCredits,
            heldMinor: 0,
          },
        },
        responsibleGamingSettings: {
          create: {},
        },
        auditLogs: {
          create: {
            action: AuditAction.USER_CREATED,
            entityType: "user",
            payload: { isDemoAccount: true, realMoneyEnabled: false, paymentsEnabled: false },
          },
        },
      },
    });

    // Ensure DEMO wallet + welcome VIRTUAL CREDITS ledger (nested create may be ignored by some stores).
    let demoWallet = await this.prisma.wallet.findFirst({
      where: { userId: user.id, mode: WalletMode.DEMO },
    });
    if (!demoWallet) {
      demoWallet = await this.prisma.wallet.create({
        data: {
          userId: user.id,
          mode: WalletMode.DEMO,
          currency: "USD",
          availableMinor: welcomeCredits,
          heldMinor: 0,
        },
      });
    }
    const existingWelcome = await this.prisma.ledgerEntry.findUnique({
      where: { idempotencyKey: `demo_start:${user.id}` },
    });
    if (!existingWelcome) {
      await this.prisma.ledgerEntry.create({
        data: {
          walletId: demoWallet.id,
          type: LedgerEntryType.DEMO_TOP_UP,
          amountMinor: welcomeCredits,
          balanceAfterMinor: demoWallet.availableMinor,
          idempotencyKey: `demo_start:${user.id}`,
          referenceType: "demo_welcome",
          referenceId: user.id,
          metadata: { creditKind: "VIRTUAL_DEMO", realMoneyEnabled: false },
        },
      });
      await this.prisma.auditLog.create({
        data: {
          action: AuditAction.DEMO_TOP_UP,
          userId: user.id,
          entityType: "wallet",
          entityId: demoWallet.id,
          payload: {
            amountMinor: welcomeCredits,
            creditKind: "VIRTUAL_DEMO",
            reason: "welcome",
            realMoneyEnabled: false,
          },
        },
      });
    }

    await this.issueEmailVerification(user.id, user.email);

    return this.createSessionForUser(user, meta, AuditAction.USER_LOGIN);
  }

  async login(raw: unknown, meta: RequestMeta = {}): Promise<AuthSessionResponse> {
    const parsed = validateLoginInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const user = await this.prisma.user.findUnique({ where: { email: parsed.value.email } });
    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const ok = await verifyPassword(parsed.value.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.createSessionForUser(user, meta, AuditAction.USER_LOGIN);
  }

  async logout(sessionId: string, userId: string): Promise<{ ok: true }> {
    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, userId, revokedAt: null },
    });
    if (session) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      await this.prisma.auditLog.create({
        data: {
          action: AuditAction.USER_LOGOUT,
          userId,
          entityType: "session",
          entityId: session.id,
        },
      });
    }
    return { ok: true };
  }

  async refresh(refreshToken: string, meta: RequestMeta = {}): Promise<AuthSessionResponse> {
    if (!refreshToken || refreshToken.length < 16) {
      throw new UnauthorizedException("Invalid refresh token");
    }
    const refreshTokenHash = hashToken(refreshToken);
    const session = await this.prisma.session.findUnique({
      where: { refreshTokenHash },
      include: { user: true },
    });
    if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    // Rotate refresh token
    const nextRefresh = generateOpaqueToken();
    const { sessionTtlDays } = loadConfig();
    const expiresAt = new Date(Date.now() + sessionTtlDays * 24 * 60 * 60 * 1000);
    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: hashToken(nextRefresh),
        expiresAt,
        userAgent: meta.userAgent ?? session.userAgent,
        ipAddress: meta.ipAddress ?? session.ipAddress,
      },
    });

    return this.issueTokens(session.user, session.id, nextRefresh);
  }

  async requestPasswordReset(raw: unknown): Promise<{ ok: true }> {
    const parsed = validatePasswordResetRequestInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const user = await this.prisma.user.findUnique({ where: { email: parsed.value.email } });
    // Always return ok to avoid account enumeration.
    if (!user) {
      return { ok: true };
    }

    const token = generateOpaqueToken();
    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        purpose: VerificationPurpose.PASSWORD_RESET,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
      },
    });

    await this.email.send({
      to: user.email,
      subject: "HILBALL password reset",
      text: `Use this token to reset your password (valid 1 hour): ${token}`,
    });

    await this.prisma.auditLog.create({
      data: {
        action: AuditAction.PASSWORD_RESET_REQUESTED,
        userId: user.id,
        entityType: "user",
        entityId: user.id,
      },
    });

    return { ok: true };
  }

  async confirmPasswordReset(raw: unknown): Promise<{ ok: true }> {
    const parsed = validatePasswordResetConfirmInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const tokenHash = hashToken(parsed.value.token);
    const record = await this.prisma.verificationToken.findUnique({ where: { tokenHash } });
    if (
      !record ||
      record.purpose !== VerificationPurpose.PASSWORD_RESET ||
      record.usedAt ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException("Invalid or expired reset token");
    }

    const passwordHash = await hashPassword(parsed.value.password);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.auditLog.create({
        data: {
          action: AuditAction.PASSWORD_RESET_COMPLETED,
          userId: record.userId,
          entityType: "user",
          entityId: record.userId,
        },
      }),
    ]);

    return { ok: true };
  }

  async confirmEmailVerification(raw: unknown): Promise<{ ok: true }> {
    const parsed = validateEmailVerifyConfirmInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const tokenHash = hashToken(parsed.value.token);
    const record = await this.prisma.verificationToken.findUnique({ where: { tokenHash } });
    if (
      !record ||
      record.purpose !== VerificationPurpose.EMAIL_VERIFY ||
      record.usedAt ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException("Invalid or expired verification token");
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: new Date() },
      }),
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.auditLog.create({
        data: {
          action: AuditAction.EMAIL_VERIFIED,
          userId: record.userId,
          entityType: "user",
          entityId: record.userId,
        },
      }),
    ]);

    return { ok: true };
  }

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException("User not found");
    }
    return toPublicUser(user);
  }

  private async issueEmailVerification(userId: string, email: string): Promise<void> {
    const token = generateOpaqueToken();
    await this.prisma.verificationToken.create({
      data: {
        userId,
        purpose: VerificationPurpose.EMAIL_VERIFY,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
      },
    });
    await this.email.send({
      to: email,
      subject: "Verify your HILBALL email",
      text: `Verify your email with this token (valid 24 hours): ${token}`,
    });
    await this.prisma.auditLog.create({
      data: {
        action: AuditAction.EMAIL_VERIFICATION_SENT,
        userId,
        entityType: "user",
        entityId: userId,
      },
    });
  }

  private async createSessionForUser(
    user: {
      id: string;
      email: string;
      displayName: string | null;
      emailVerifiedAt: Date | null;
      phoneVerifiedAt: Date | null;
      isDemoAccount: boolean;
      jurisdiction: string | null;
      dateOfBirth: Date | null;
      twoFactorEnabled: boolean;
      createdAt: Date;
    },
    meta: RequestMeta,
    auditAction: AuditAction,
  ): Promise<AuthSessionResponse> {
    const refreshToken = generateOpaqueToken();
    const { sessionTtlDays } = loadConfig();
    const expiresAt = new Date(Date.now() + sessionTtlDays * 24 * 60 * 60 * 1000);
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(refreshToken),
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: auditAction,
        userId: user.id,
        entityType: "session",
        entityId: session.id,
      },
    });

    return this.issueTokens(user, session.id, refreshToken);
  }

  private issueTokens(
    user: {
      id: string;
      email: string;
      displayName: string | null;
      emailVerifiedAt: Date | null;
      phoneVerifiedAt: Date | null;
      isDemoAccount: boolean;
      jurisdiction: string | null;
      dateOfBirth: Date | null;
      twoFactorEnabled: boolean;
      createdAt: Date;
    },
    sessionId: string,
    refreshToken: string,
  ): AuthSessionResponse {
    const { jwtAccessSecret } = loadConfig();
    const { token, expiresAt } = createAccessToken(
      {
        sub: user.id,
        email: user.email,
        sid: sessionId,
        isDemoAccount: user.isDemoAccount,
      },
      jwtAccessSecret,
    );

    return {
      user: toPublicUser(user),
      tokens: {
        accessToken: token,
        refreshToken,
        accessTokenExpiresAt: expiresAt.toISOString(),
        tokenType: "Bearer",
      },
    };
  }
}

function toPublicUser(user: {
  id: string;
  email: string;
  displayName: string | null;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  isDemoAccount: boolean;
  jurisdiction: string | null;
  dateOfBirth: Date | null;
  twoFactorEnabled: boolean;
  createdAt: Date;
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    emailVerified: Boolean(user.emailVerifiedAt),
    phoneVerified: Boolean(user.phoneVerifiedAt),
    isDemoAccount: user.isDemoAccount,
    jurisdiction: user.jurisdiction,
    dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : null,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt.toISOString(),
  };
}
