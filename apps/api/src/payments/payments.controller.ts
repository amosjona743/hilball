import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  getPaymentProvider,
  PaymentsDisabledError,
  type CreatePaymentIntentInput,
} from "@hilball/payments";
import { AuditAction } from "@prisma/client";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { PrismaService } from "../prisma/prisma.service";

@ApiTags("payments")
@Controller("payments")
export class PaymentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("status")
  @ApiOperation({ summary: "Payment provider status (always disabled)" })
  status() {
    return getPaymentProvider().getStatus();
  }

  @Post("intents")
  @HttpCode(403)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create payment intent — always rejected while payments disabled" })
  async createIntent(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    const provider = getPaymentProvider();
    const input = normalizeIntent(user.userId, body);

    try {
      await provider.createIntent(input);
      // Unreachable while PAYMENTS_ENABLED is false.
      return { ok: false };
    } catch (err) {
      await this.prisma.auditLog.create({
        data: {
          action: AuditAction.PAYMENT_ATTEMPT_BLOCKED,
          userId: user.userId,
          entityType: "payment_intent",
          payload: {
            direction: input.direction,
            amountMinor: input.amountMinor,
            currency: input.currency,
            realMoneyEnabled: false,
            paymentsEnabled: false,
          },
        },
      });

      if (err instanceof PaymentsDisabledError) {
        return {
          error: err.code,
          message: err.message,
          paymentsEnabled: false,
          realMoneyEnabled: false,
        };
      }
      throw err;
    }
  }
}

function normalizeIntent(userId: string, body: unknown): CreatePaymentIntentInput {
  const obj = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const amountMinor = obj.amountMinor;
  const currency = typeof obj.currency === "string" ? obj.currency.toUpperCase() : "USD";
  const idempotencyKey =
    typeof obj.idempotencyKey === "string" && obj.idempotencyKey.length >= 8
      ? obj.idempotencyKey
      : null;

  if (typeof amountMinor !== "number" || !Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new BadRequestException("amountMinor must be a positive integer (minor units)");
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new BadRequestException("currency must be a 3-letter code");
  }
  if (!idempotencyKey) {
    throw new BadRequestException("idempotencyKey is required (min 8 chars)");
  }

  return {
    userId,
    direction: obj.direction === "withdrawal" ? "withdrawal" : "deposit",
    amountMinor,
    currency,
    idempotencyKey,
  };
}
