-- Phase 6: admin console expansions — KYC status + support tickets + audit actions.
-- Real-money deposits/withdrawals/wagering remain disabled at product gates.

-- AlterEnum AuditAction
ALTER TYPE "AuditAction" ADD VALUE 'SUPPORT_TICKET_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'SUPPORT_TICKET_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'KYC_STATUS_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'SETTINGS_UPDATED';

-- CreateEnum
CREATE TYPE "KycStatus" AS ENUM ('NOT_STARTED', 'PENDING_REVIEW', 'VERIFIED', 'REJECTED', 'NOT_REQUIRED_DEMO');

-- CreateEnum
CREATE TYPE "SupportTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING_PLAYER', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "SupportTicketCategory" AS ENUM ('ACCOUNT', 'WALLET', 'BETTING', 'TECHNICAL', 'RG', 'OTHER');

-- AlterTable users
ALTER TABLE "users" ADD COLUMN "kycStatus" "KycStatus" NOT NULL DEFAULT 'NOT_REQUIRED_DEMO';
ALTER TABLE "users" ADD COLUMN "kycUpdatedAt" TIMESTAMP(3);
ALTER TABLE "users" ADD COLUMN "kycNotes" TEXT;

CREATE INDEX "users_kycStatus_idx" ON "users"("kycStatus");

-- CreateTable support_tickets
CREATE TABLE "support_tickets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "category" "SupportTicketCategory" NOT NULL DEFAULT 'OTHER',
    "status" "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
    "assignedAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "support_ticket_messages" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "authorUserId" TEXT,
    "authorAdminId" TEXT,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "support_tickets_status_createdAt_idx" ON "support_tickets"("status", "createdAt");
CREATE INDEX "support_tickets_userId_createdAt_idx" ON "support_tickets"("userId", "createdAt");
CREATE INDEX "support_ticket_messages_ticketId_createdAt_idx" ON "support_ticket_messages"("ticketId", "createdAt");

ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
