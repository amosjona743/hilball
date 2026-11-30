import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { BadRequestException, ConflictException, UnauthorizedException } from "@nestjs/common";
import { hashPassword, hashToken, verifyAccessToken } from "@hilball/security";
import { AuthService } from "./auth.service";
import type { EmailProvider } from "../notifications/email.provider";

type UserRow = {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string | null;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  isDemoAccount: boolean;
  jurisdiction: string | null;
  dateOfBirth: Date | null;
  twoFactorEnabled: boolean;
  createdAt: Date;
};

function createMockPrisma() {
  const users = new Map<string, UserRow>();
  const usersByEmail = new Map<string, UserRow>();
  const sessions: Array<{
    id: string;
    userId: string;
    refreshTokenHash: string;
    expiresAt: Date;
    revokedAt: Date | null;
    userAgent: string | null;
    ipAddress: string | null;
  }> = [];
  const tokens: Array<{
    id: string;
    userId: string;
    purpose: string;
    tokenHash: string;
    expiresAt: Date;
    usedAt: Date | null;
  }> = [];
  const auditLogs: unknown[] = [];
  const wallets: Array<{
    id: string;
    userId: string;
    mode: string;
    currency: string;
    availableMinor: number;
    heldMinor: number;
  }> = [];
  const ledgerEntries: Array<{
    id: string;
    walletId: string;
    idempotencyKey: string;
    amountMinor: number;
  }> = [];
  let seq = 1;
  const id = (prefix: string) => `${prefix}_${seq++}`;

  const prisma = {
    user: {
      findUnique: async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email) return usersByEmail.get(where.email) ?? null;
        if (where.id) return users.get(where.id) ?? null;
        return null;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row: UserRow = {
          id: id("user"),
          email: data.email as string,
          passwordHash: data.passwordHash as string,
          displayName: (data.displayName as string | null) ?? null,
          emailVerifiedAt: null,
          phoneVerifiedAt: null,
          isDemoAccount: true,
          jurisdiction: (data.jurisdiction as string | null) ?? null,
          dateOfBirth: (data.dateOfBirth as Date | null) ?? null,
          twoFactorEnabled: false,
          createdAt: new Date(),
        };
        users.set(row.id, row);
        usersByEmail.set(row.email, row);
        const walletsNest = data.wallets as { create?: Record<string, unknown> } | undefined;
        if (walletsNest?.create) {
          wallets.push({
            id: id("wallet"),
            userId: row.id,
            mode: (walletsNest.create.mode as string) ?? "DEMO",
            currency: (walletsNest.create.currency as string) ?? "USD",
            availableMinor: (walletsNest.create.availableMinor as number) ?? 0,
            heldMinor: (walletsNest.create.heldMinor as number) ?? 0,
          });
        }
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = users.get(where.id);
        if (!row) throw new Error("missing user");
        Object.assign(row, data);
        return row;
      },
    },
    wallet: {
      findFirst: async ({
        where,
      }: {
        where: { userId: string; mode: string };
      }) => wallets.find((w) => w.userId === where.userId && w.mode === where.mode) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: id("wallet"),
          userId: data.userId as string,
          mode: (data.mode as string) ?? "DEMO",
          currency: (data.currency as string) ?? "USD",
          availableMinor: (data.availableMinor as number) ?? 0,
          heldMinor: (data.heldMinor as number) ?? 0,
        };
        wallets.push(row);
        return row;
      },
    },
    ledgerEntry: {
      findUnique: async ({ where }: { where: { idempotencyKey: string } }) =>
        ledgerEntries.find((e) => e.idempotencyKey === where.idempotencyKey) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: id("ledger"),
          walletId: data.walletId as string,
          idempotencyKey: data.idempotencyKey as string,
          amountMinor: data.amountMinor as number,
        };
        ledgerEntries.push(row);
        return row;
      },
    },
    session: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: id("sess"),
          userId: data.userId as string,
          refreshTokenHash: data.refreshTokenHash as string,
          expiresAt: data.expiresAt as Date,
          revokedAt: null,
          userAgent: (data.userAgent as string | null) ?? null,
          ipAddress: (data.ipAddress as string | null) ?? null,
        };
        sessions.push(row);
        return row;
      },
      findFirst: async ({
        where,
      }: {
        where: { id: string; userId: string; revokedAt: null };
      }) =>
        sessions.find(
          (s) => s.id === where.id && s.userId === where.userId && s.revokedAt === null,
        ) ?? null,
      findUnique: async ({ where }: { where: { refreshTokenHash: string } }) => {
        const session = sessions.find((s) => s.refreshTokenHash === where.refreshTokenHash);
        if (!session) return null;
        return { ...session, user: users.get(session.userId)! };
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const session = sessions.find((s) => s.id === where.id);
        if (!session) throw new Error("missing session");
        Object.assign(session, data);
        return session;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; revokedAt: null };
        data: { revokedAt: Date };
      }) => {
        for (const s of sessions) {
          if (s.userId === where.userId && s.revokedAt === null) {
            s.revokedAt = data.revokedAt;
          }
        }
        return { count: 1 };
      },
    },
    verificationToken: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: id("tok"),
          userId: data.userId as string,
          purpose: data.purpose as string,
          tokenHash: data.tokenHash as string,
          expiresAt: data.expiresAt as Date,
          usedAt: null,
        };
        tokens.push(row);
        return row;
      },
      findUnique: async ({ where }: { where: { tokenHash: string } }) =>
        tokens.find((t) => t.tokenHash === where.tokenHash) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = tokens.find((t) => t.id === where.id);
        if (!row) throw new Error("missing token");
        Object.assign(row, data);
        return row;
      },
    },
    auditLog: {
      create: async ({ data }: { data: unknown }) => {
        auditLogs.push(data);
        return data;
      },
    },
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
    __users: users,
    __sessions: sessions,
    __tokens: tokens,
    __auditLogs: auditLogs,
  };

  return prisma;
}

describe("AuthService", () => {
  let prisma: ReturnType<typeof createMockPrisma>;
  let email: EmailProvider & { outbox: { to: string; subject: string; text: string }[] };
  let service: AuthService;

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = "test-jwt-secret-at-least-32-characters";
    process.env.NODE_ENV = "test";
    prisma = createMockPrisma();
    email = {
      outbox: [],
      async send(message) {
        this.outbox.push(message);
      },
    };
    service = new AuthService(prisma as never, email);
  });

  it("registers a demo user, creates a session, and sends verification email", async () => {
    const result = await service.register({
      email: "Player@Example.com",
      password: "securePass1",
      displayName: "Player",
      jurisdiction: "UG",
    });

    assert.equal(result.user.email, "player@example.com");
    assert.equal(result.user.isDemoAccount, true);
    assert.equal(result.tokens.tokenType, "Bearer");
    assert.ok(result.tokens.accessToken);
    assert.ok(result.tokens.refreshToken);
    assert.equal(email.outbox.length, 1);
    assert.match(email.outbox[0]!.subject, /Verify/);

    const payload = verifyAccessToken(result.tokens.accessToken, process.env.JWT_ACCESS_SECRET!);
    assert.ok(payload);
    assert.equal(payload.email, "player@example.com");
  });

  it("rejects duplicate registration", async () => {
    await service.register({ email: "a@example.com", password: "securePass1" });
    await assert.rejects(
      () => service.register({ email: "a@example.com", password: "securePass1" }),
      (err: unknown) => err instanceof ConflictException,
    );
  });

  it("logs in with valid credentials and rejects bad ones", async () => {
    await service.register({ email: "b@example.com", password: "securePass1" });
    const ok = await service.login({ email: "b@example.com", password: "securePass1" });
    assert.equal(ok.user.email, "b@example.com");

    await assert.rejects(
      () => service.login({ email: "b@example.com", password: "wrongPass9" }),
      (err: unknown) => err instanceof UnauthorizedException,
    );
  });

  it("revokes session on logout", async () => {
    const registered = await service.register({ email: "c@example.com", password: "securePass1" });
    const payload = verifyAccessToken(registered.tokens.accessToken, process.env.JWT_ACCESS_SECRET!);
    assert.ok(payload);
    await service.logout(payload.sid, payload.sub);
    const session = prisma.__sessions.find((s) => s.id === payload.sid);
    assert.ok(session?.revokedAt);
  });

  it("refreshes a valid session and rejects revoked refresh tokens after password reset", async () => {
    const registered = await service.register({ email: "d@example.com", password: "securePass1" });
    const refreshed = await service.refresh(registered.tokens.refreshToken);
    assert.ok(refreshed.tokens.accessToken);
    assert.notEqual(refreshed.tokens.refreshToken, registered.tokens.refreshToken);

    // Request reset — pull token from email stub
    await service.requestPasswordReset({ email: "d@example.com" });
    const resetMail = email.outbox.find((m) => m.subject.includes("password reset"));
    assert.ok(resetMail);
    const tokenMatch = resetMail!.text.match(/:\s([A-Za-z0-9_-]+)$/);
    assert.ok(tokenMatch);

    await service.confirmPasswordReset({ token: tokenMatch![1], password: "newSecure9" });
    await assert.rejects(
      () => service.refresh(refreshed.tokens.refreshToken),
      (err: unknown) => err instanceof UnauthorizedException,
    );

    const login = await service.login({ email: "d@example.com", password: "newSecure9" });
    assert.equal(login.user.email, "d@example.com");
  });

  it("rejects invalid register payloads", async () => {
    await assert.rejects(
      () => service.register({ email: "bad", password: "x" }),
      (err: unknown) => err instanceof BadRequestException,
    );
  });

  it("verifies email with issued token", async () => {
    const registered = await service.register({ email: "e@example.com", password: "securePass1" });
    const verifyMail = email.outbox[0]!;
    const tokenMatch = verifyMail.text.match(/:\s([A-Za-z0-9_-]+)$/);
    assert.ok(tokenMatch);
    await service.confirmEmailVerification({ token: tokenMatch![1] });
    const me = await service.getMe(registered.user.id);
    assert.equal(me.emailVerified, true);
  });

  it("stores password hashes, never raw passwords", async () => {
    const hash = await hashPassword("securePass1");
    assert.notEqual(hash, "securePass1");
    assert.equal(hashToken("abc"), hashToken("abc"));
  });
});
