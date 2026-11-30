/**
 * Integer minor-unit guards. Never use floating-point for money.
 */

import { toMinorUnits, type MinorUnits } from "@hilball/shared-types";

export function assertPositiveMinor(value: number, label = "amountMinor"): MinorUnits {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer (minor units)`);
  }
  return toMinorUnits(value);
}

export function assertNonNegativeMinor(value: number, label = "amountMinor"): MinorUnits {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer (minor units)`);
  }
  return toMinorUnits(value);
}

export function sumMinor(values: readonly number[]): MinorUnits {
  let total = 0;
  for (const value of values) {
    if (!Number.isInteger(value)) {
      throw new Error("minor unit values must be integers");
    }
    total += value;
  }
  if (!Number.isInteger(total)) {
    throw new Error("minor unit sum overflowed integer precision");
  }
  return toMinorUnits(total);
}
