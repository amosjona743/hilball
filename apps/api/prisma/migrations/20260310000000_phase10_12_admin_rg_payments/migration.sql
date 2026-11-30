-- Phase 10–12: admin RBAC, responsible gaming / self-exclusion, payment gate audit enums.
-- Real-money and payment rails remain disabled at the product-gate layer.

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'OPERATIONS', 'FINANCE_READ', 'COMPLIANCE', 'SUPPORT_READ');

-- CreateEnum
CREATE TYPE "SelfExclusionStatus" AS ENUM ('NONE', 'COOL_OFF', 'SELF_EXCLUDED');

-- AlterEnum AuditAction
ALTER TYPE "AuditAction" ADD VALUE 'ADMIN_LOGIN';
ALTER TYPE "AuditAction" ADD VALUE 'ADMIN_LOGOUT';
ALTER TYPE "AuditAction" ADD VALUE 'ROUNDS_PAUSED';
ALTER TYPE "AuditAction" ADD VALUE 'ROUNDS_RESUMED';
ALTER TYPE "AuditAction" ADD VALUE 'RG_LIMITS_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'SELF_EXCLUSION_SET';
ALTER TYPE "AuditAction" ADD VALUE 'PAYMENT_ATTEMPT_BLOCKED';

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "displayName" TEXT,
    "role" "AdminRole" NOT NULL DEFAULT 'SUPPORT_READ',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_sessions" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "responsible_gaming_settings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyLossLimitMinor" INTEGER,
    "weeklyLossLimitMinor" INTEGER,
    "monthlyLossLimitMinor" INTEGER,
    "sessionLimitMinutes" INTEGER,
    "coolOffUntil" TIMESTAMP(3),
    "selfExcludedUntil" TIMESTAMP(3),
    "selfExclusionStatus" "SelfExclusionStatus" NOT NULL DEFAULT 'NONE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "responsible_gaming_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "admin_users_role_idx" ON "admin_users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "admin_sessions_refreshTokenHash_key" ON "admin_sessions"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "admin_sessions_adminUserId_idx" ON "admin_sessions"("adminUserId");

-- CreateIndex
CREATE INDEX "admin_sessions_expiresAt_idx" ON "admin_sessions"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "responsible_gaming_settings_userId_key" ON "responsible_gaming_settings"("userId");

-- CreateIndex
CREATE INDEX "responsible_gaming_settings_selfExclusionStatus_idx" ON "responsible_gaming_settings"("selfExclusionStatus");

-- AddForeignKey
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "responsible_gaming_settings" ADD CONSTRAINT "responsible_gaming_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
