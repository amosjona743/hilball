import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthenticatedAdmin } from "./admin.types";
import { AUTH_ADMIN_KEY } from "./admin-jwt.guard";

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedAdmin => {
    const req = ctx.switchToHttp().getRequest<Record<string, AuthenticatedAdmin | undefined>>();
    const admin = req[AUTH_ADMIN_KEY];
    if (!admin) {
      throw new Error("CurrentAdmin missing — ensure AdminJwtGuard ran");
    }
    return admin;
  },
);
