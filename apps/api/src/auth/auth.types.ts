import type { AuthSessionResponse, PublicUser } from "@hilball/shared-types";

export type { AuthSessionResponse, PublicUser };

export interface RequestMeta {
  userAgent?: string;
  ipAddress?: string;
}

export interface AuthenticatedUser {
  userId: string;
  email: string;
  sessionId: string;
  isDemoAccount: boolean;
}

/**
 * Age/jurisdiction fields are stored on the user profile in Phase 2.
 * Enforcement (block underage / blocked jurisdictions) is intentionally not
 * wired as hard gates yet — KYC/IDV and geo policy come in later phases.
 * Real-money remains disabled regardless of profile completeness.
 */
export const COMPLIANCE_GATES_DOC = {
  ageEnforcementEnabled: false as const,
  jurisdictionEnforcementEnabled: false as const,
  kycRequiredForRealMoney: true as const,
  note: "Profile stores dateOfBirth + jurisdiction; enforcement gates are documented only in Phase 2.",
};
