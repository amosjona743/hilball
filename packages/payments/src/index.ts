/**
 * Payment provider abstraction for HILBALL.
 *
 * Real-money deposits / withdrawals stay DISABLED until licences,
 * certification, and provider approvals are documented complete.
 * Callers must use `getPaymentProvider()` which always returns the
 * disabled implementation while the product gate is off.
 */

import { toMinorUnits, type MinorUnits } from "@hilball/shared-types";

/** Hard product gate — never flip without documented approvals. */
export const PAYMENTS_ENABLED = false as const;

export type PaymentDirection = "deposit" | "withdrawal";

export interface PaymentIntent {
  id: string;
  userId: string;
  direction: PaymentDirection;
  /** Integer minor units only. */
  amountMinor: MinorUnits;
  currency: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface PaymentProviderStatus {
  paymentsEnabled: false;
  providerId: string;
  providerName: string;
  realMoneyEnabled: false;
  message: string;
}

export interface CreatePaymentIntentInput {
  userId: string;
  direction: PaymentDirection;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
}

export class PaymentsDisabledError extends Error {
  readonly code = "payments_disabled" as const;
  readonly paymentsEnabled = false as const;
  readonly realMoneyEnabled = false as const;

  constructor(message = "Payment rails are disabled. Real-money remains off.") {
    super(message);
    this.name = "PaymentsDisabledError";
  }
}

export interface PaymentProvider {
  readonly id: string;
  readonly name: string;
  getStatus(): PaymentProviderStatus;
  createIntent(input: CreatePaymentIntentInput): Promise<PaymentIntent>;
  captureIntent(intentId: string): Promise<PaymentIntent>;
  cancelIntent(intentId: string): Promise<PaymentIntent>;
}

/**
 * Always-on disabled provider. Any money movement attempt throws.
 */
export class DisabledPaymentProvider implements PaymentProvider {
  readonly id = "disabled";
  readonly name = "DisabledPaymentProvider";

  getStatus(): PaymentProviderStatus {
    return {
      paymentsEnabled: false,
      providerId: this.id,
      providerName: this.name,
      realMoneyEnabled: false,
      message:
        "Payment provider abstraction is present but DISABLED. Demo wallets only until approvals.",
    };
  }

  async createIntent(input: CreatePaymentIntentInput): Promise<PaymentIntent> {
    assertDisabledIntentShape(input);
    throw new PaymentsDisabledError(
      `Cannot create ${input.direction} intent — payments are disabled (amountMinor=${input.amountMinor}).`,
    );
  }

  async captureIntent(_intentId: string): Promise<PaymentIntent> {
    throw new PaymentsDisabledError("Cannot capture payment intent — payments are disabled.");
  }

  async cancelIntent(_intentId: string): Promise<PaymentIntent> {
    throw new PaymentsDisabledError("Cannot cancel payment intent — payments are disabled.");
  }
}

function assertDisabledIntentShape(input: CreatePaymentIntentInput): void {
  if (!input.userId || typeof input.userId !== "string") {
    throw new Error("userId is required");
  }
  if (input.direction !== "deposit" && input.direction !== "withdrawal") {
    throw new Error("direction must be deposit or withdrawal");
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new Error("amountMinor must be a positive integer");
  }
  // Ensure callers stay on the integer-minor-units convention even when disabled.
  toMinorUnits(input.amountMinor);
  if (!/^[A-Z]{3}$/.test(input.currency)) {
    throw new Error("currency must be a 3-letter code");
  }
  if (!input.idempotencyKey || input.idempotencyKey.length < 8) {
    throw new Error("idempotencyKey is required");
  }
}

const defaultProvider = new DisabledPaymentProvider();

/** Factory — always returns the disabled provider while PAYMENTS_ENABLED is false. */
export function getPaymentProvider(): PaymentProvider {
  if (PAYMENTS_ENABLED) {
    throw new Error(
      "PAYMENTS_ENABLED must stay false until licences, certification, and provider approvals are complete.",
    );
  }
  return defaultProvider;
}
