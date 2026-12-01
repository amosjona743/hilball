import { Injectable, NotFoundException } from "@nestjs/common";
import { KycStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export type AdminUserListItem = {
  id: string;
  email: string;
  displayName: string | null;
  isDemoAccount: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  kycStatus: KycStatus;
  kycUpdatedAt: string | null;
  jurisdiction: string | null;
  createdAt: string;
  walletCount: number;
  openBetCount: number;
};

export type AdminKycListItem = AdminUserListItem & {
  kycNotes: string | null;
};

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(limit = 50): Promise<AdminUserListItem[]> {
    const take = Math.min(Math.max(1, limit), 200);
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take,
      include: {
        _count: {
          select: {
            wallets: true,
            bets: { where: { status: "OPEN" } },
          },
        },
      },
    });
    return users.map(toAdminUserListItem);
  }

  async getUser(userId: string): Promise<AdminUserListItem> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            wallets: true,
            bets: { where: { status: "OPEN" } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException("User not found");
    return toAdminUserListItem(user);
  }

  async listKyc(limit = 50, status?: KycStatus): Promise<AdminKycListItem[]> {
    const take = Math.min(Math.max(1, limit), 200);
    const users = await this.prisma.user.findMany({
      where: status ? { kycStatus: status } : undefined,
      orderBy: [{ kycUpdatedAt: "desc" }, { createdAt: "desc" }],
      take,
      include: {
        _count: {
          select: {
            wallets: true,
            bets: { where: { status: "OPEN" } },
          },
        },
      },
    });
    return users.map((u) => ({
      ...toAdminUserListItem(u),
      kycNotes: u.kycNotes,
    }));
  }

  async updateKycStatus(
    userId: string,
    input: { status: KycStatus; notes?: string },
  ): Promise<AdminKycListItem> {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundException("User not found");

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        kycStatus: input.status,
        kycNotes: input.notes ?? existing.kycNotes,
        kycUpdatedAt: new Date(),
      },
      include: {
        _count: {
          select: {
            wallets: true,
            bets: { where: { status: "OPEN" } },
          },
        },
      },
    });

    return {
      ...toAdminUserListItem(updated),
      kycNotes: updated.kycNotes,
    };
  }

  async countPendingKyc(): Promise<number> {
    return this.prisma.user.count({ where: { kycStatus: KycStatus.PENDING_REVIEW } });
  }

  async countUsers(): Promise<number> {
    return this.prisma.user.count();
  }
}

function toAdminUserListItem(user: {
  id: string;
  email: string;
  displayName: string | null;
  isDemoAccount: boolean;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  twoFactorEnabled: boolean;
  kycStatus: KycStatus;
  kycUpdatedAt: Date | null;
  jurisdiction: string | null;
  createdAt: Date;
  _count: { wallets: number; bets: number };
}): AdminUserListItem {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    isDemoAccount: user.isDemoAccount,
    emailVerified: Boolean(user.emailVerifiedAt),
    phoneVerified: Boolean(user.phoneVerifiedAt),
    twoFactorEnabled: user.twoFactorEnabled,
    kycStatus: user.kycStatus,
    kycUpdatedAt: user.kycUpdatedAt?.toISOString() ?? null,
    jurisdiction: user.jurisdiction,
    createdAt: user.createdAt.toISOString(),
    walletCount: user._count.wallets,
    openBetCount: user._count.bets,
  };
}
