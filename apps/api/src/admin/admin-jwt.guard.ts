import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { loadConfig } from "@hilball/configuration";
import { verifyAdminAccessToken } from "@hilball/security";
import {
  ADMIN_ROLE_PERMISSIONS,
  AdminRole,
} from "@hilball/shared-types";
import type { Request } from "express";
import type { AuthenticatedAdmin } from "./admin.types";

export const AUTH_ADMIN_KEY = "hilballAdmin";

@Injectable()
export class AdminJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request & { [AUTH_ADMIN_KEY]?: AuthenticatedAdmin }>();
    const token = extractAdminAccessToken(req);
    if (!token) {
      throw new UnauthorizedException("Missing admin access token");
    }
    const { jwtAccessSecret } = loadConfig();
    const payload = verifyAdminAccessToken(token, jwtAccessSecret);
    if (!payload) {
      throw new UnauthorizedException("Invalid or expired admin access token");
    }
    const role = payload.role as AdminRole;
    if (!Object.values(AdminRole).includes(role)) {
      throw new UnauthorizedException("Invalid admin role claim");
    }
    req[AUTH_ADMIN_KEY] = {
      adminUserId: payload.sub,
      email: payload.email,
      sessionId: payload.sid,
      role,
      permissions: ADMIN_ROLE_PERMISSIONS[role],
    };
    return true;
  }
}

function extractAdminAccessToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)hilball_admin_access=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}
