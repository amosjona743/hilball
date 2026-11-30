import type { AdminPermission, AdminRole } from "@hilball/shared-types";

export interface AuthenticatedAdmin {
  adminUserId: string;
  email: string;
  sessionId: string;
  role: AdminRole;
  permissions: readonly AdminPermission[];
}

export interface AdminRequestMeta {
  userAgent?: string;
  ipAddress?: string;
}
