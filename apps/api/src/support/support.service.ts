import { Injectable, NotFoundException } from "@nestjs/common";
import {
  AuditAction,
  SupportTicketCategory,
  SupportTicketStatus,
} from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

export type SupportTicketMessageDto = {
  id: string;
  authorUserId: string | null;
  authorAdminId: string | null;
  body: string;
  createdAt: string;
};

export type SupportTicketDto = {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  assignedAdminId: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  messages: SupportTicketMessageDto[];
};

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listTickets(limit = 50, status?: SupportTicketStatus): Promise<SupportTicketDto[]> {
    const take = Math.min(Math.max(1, limit), 100);
    const rows = await this.prisma.supportTicket.findMany({
      where: status ? { status } : undefined,
      orderBy: { updatedAt: "desc" },
      take,
      include: {
        user: { select: { email: true } },
        messages: { orderBy: { createdAt: "asc" }, take: 50 },
      },
    });
    return rows.map(toTicketDto);
  }

  async getTicket(ticketId: string): Promise<SupportTicketDto> {
    const row = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        user: { select: { email: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!row) throw new NotFoundException("Support ticket not found");
    return toTicketDto(row);
  }

  async createTicketForUser(
    userId: string,
    input: { subject: string; category: SupportTicketCategory; body: string },
  ): Promise<SupportTicketDto> {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId,
        subject: input.subject,
        category: input.category,
        status: SupportTicketStatus.OPEN,
        messages: {
          create: {
            authorUserId: userId,
            body: input.body,
          },
        },
      },
      include: {
        user: { select: { email: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    await this.audit.append({
      action: AuditAction.SUPPORT_TICKET_CREATED,
      userId,
      entityType: "support_ticket",
      entityId: ticket.id,
      payload: { subject: ticket.subject, category: ticket.category },
    });

    return toTicketDto(ticket);
  }

  async updateTicketByAdmin(
    ticketId: string,
    adminUserId: string,
    input: {
      status?: SupportTicketStatus;
      assignedAdminId?: string | null;
      replyBody?: string;
    },
  ): Promise<SupportTicketDto> {
    const existing = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!existing) throw new NotFoundException("Support ticket not found");

    const closed =
      input.status === SupportTicketStatus.CLOSED || input.status === SupportTicketStatus.RESOLVED;

    await this.prisma.$transaction(async (tx) => {
      await tx.supportTicket.update({
        where: { id: ticketId },
        data: {
          status: input.status ?? undefined,
          assignedAdminId:
            input.assignedAdminId === undefined ? undefined : input.assignedAdminId,
          closedAt: closed ? new Date() : input.status ? null : undefined,
        },
      });
      if (input.replyBody) {
        await tx.supportTicketMessage.create({
          data: {
            ticketId,
            authorAdminId: adminUserId,
            body: input.replyBody,
          },
        });
      }
    });

    await this.audit.append({
      action: AuditAction.SUPPORT_TICKET_UPDATED,
      entityType: "support_ticket",
      entityId: ticketId,
      payload: {
        adminUserId,
        status: input.status ?? null,
        assignedAdminId: input.assignedAdminId ?? null,
        replied: Boolean(input.replyBody),
      },
    });

    return this.getTicket(ticketId);
  }

  async countOpen(): Promise<number> {
    return this.prisma.supportTicket.count({
      where: {
        status: {
          in: [
            SupportTicketStatus.OPEN,
            SupportTicketStatus.IN_PROGRESS,
            SupportTicketStatus.WAITING_PLAYER,
          ],
        },
      },
    });
  }
}

function toTicketDto(row: {
  id: string;
  userId: string;
  subject: string;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  assignedAdminId: string | null;
  createdAt: Date;
  updatedAt: Date;
  closedAt: Date | null;
  user: { email: string };
  messages: Array<{
    id: string;
    authorUserId: string | null;
    authorAdminId: string | null;
    body: string;
    createdAt: Date;
  }>;
}): SupportTicketDto {
  return {
    id: row.id,
    userId: row.userId,
    userEmail: row.user.email,
    subject: row.subject,
    category: row.category,
    status: row.status,
    assignedAdminId: row.assignedAdminId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    closedAt: row.closedAt?.toISOString() ?? null,
    messages: row.messages.map((m) => ({
      id: m.id,
      authorUserId: m.authorUserId,
      authorAdminId: m.authorAdminId,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}
