import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { adminHasPermission, type AdminPermission } from "@hilball/shared-types";
import { AUTH_ADMIN_KEY } from "./admin-jwt.guard";
import type { AuthenticatedAdmin } from "./admin.types";

export const ADMIN_PERMISSIONS_KEY = "adminPermissions";

/** Require at least one of the listed permissions. */
export const RequireAdminPermissions = (...permissions: AdminPermission[]) =>
  SetMetadata(ADMIN_PERMISSIONS_KEY, permissions);

@Injectable()
export class AdminRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AdminPermission[]>(ADMIN_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Record<string, AuthenticatedAdmin | undefined>>();
    const admin = req[AUTH_ADMIN_KEY];
    if (!admin) {
      throw new UnauthorizedException("Admin authentication required");
    }
    const ok = required.some((permission) => adminHasPermission(admin.role, permission));
    if (!ok) {
      throw new ForbiddenException({
        message: "Insufficient admin permissions",
        required,
        role: admin.role,
      });
    }
    return true;
  }
}
