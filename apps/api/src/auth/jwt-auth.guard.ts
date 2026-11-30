import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { loadConfig } from "@hilball/configuration";
import { verifyAccessToken } from "@hilball/security";
import type { Request } from "express";
import type { AuthenticatedUser } from "./auth.types";

export const AUTH_USER_KEY = "hilballUser";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request & { [AUTH_USER_KEY]?: AuthenticatedUser }>();
    const token = extractAccessToken(req);
    if (!token) {
      throw new UnauthorizedException("Missing access token");
    }
    const { jwtAccessSecret } = loadConfig();
    const payload = verifyAccessToken(token, jwtAccessSecret);
    if (!payload) {
      throw new UnauthorizedException("Invalid or expired access token");
    }
    req[AUTH_USER_KEY] = {
      userId: payload.sub,
      email: payload.email,
      sessionId: payload.sid,
      isDemoAccount: payload.isDemoAccount,
    };
    return true;
  }
}

function extractAccessToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)hilball_access=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}
