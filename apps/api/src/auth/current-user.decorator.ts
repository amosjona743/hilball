import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthenticatedUser } from "./auth.types";
import { AUTH_USER_KEY } from "./jwt-auth.guard";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest<Record<string, AuthenticatedUser | undefined>>();
    const user = req[AUTH_USER_KEY];
    if (!user) {
      throw new Error("CurrentUser missing — ensure JwtAuthGuard ran");
    }
    return user;
  },
);
