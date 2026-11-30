import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { loadConfig } from "@hilball/configuration";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { COMPLIANCE_GATES_DOC } from "./auth.types";
import { CurrentUser } from "./current-user.decorator";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { AuthRateLimitGuard } from "./rate-limit.guard";
import type { AuthenticatedUser } from "./auth.types";

@ApiTags("auth")
@Controller("auth")
@UseGuards(AuthRateLimitGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @ApiOperation({ summary: "Register a demo player account" })
  async register(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.register(body, metaFrom(req));
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    return result;
  }

  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Login with email and password" })
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.login(body, metaFrom(req));
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    return result;
  }

  @Post("logout")
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Revoke the current session" })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.logout(user.sessionId, user.userId);
    clearAuthCookies(res);
    return result;
  }

  @Post("refresh")
  @HttpCode(200)
  @ApiOperation({ summary: "Rotate refresh token and issue a new access token" })
  async refresh(
    @Body() body: { refreshToken?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = body?.refreshToken ?? readCookie(req, "hilball_refresh");
    const result = await this.auth.refresh(refreshToken ?? "", metaFrom(req));
    setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    return result;
  }

  @Post("password-reset/request")
  @HttpCode(200)
  @ApiOperation({ summary: "Request a password reset email (stub delivery)" })
  requestPasswordReset(@Body() body: unknown) {
    return this.auth.requestPasswordReset(body);
  }

  @Post("password-reset/confirm")
  @HttpCode(200)
  @ApiOperation({ summary: "Confirm password reset with token" })
  confirmPasswordReset(@Body() body: unknown) {
    return this.auth.confirmPasswordReset(body);
  }

  @Post("email/verify")
  @HttpCode(200)
  @ApiOperation({ summary: "Confirm email verification with token" })
  verifyEmail(@Body() body: unknown) {
    return this.auth.confirmEmailVerification(body);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Return the authenticated player profile" })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.getMe(user.userId);
  }

  @Get("compliance-gates")
  @ApiOperation({
    summary: "Documented age/jurisdiction gates (not enforced in Phase 2)",
  })
  complianceGates() {
    return COMPLIANCE_GATES_DOC;
  }
}

function metaFrom(req: Request) {
  return {
    userAgent: req.headers["user-agent"],
    ipAddress: req.ip ?? req.socket.remoteAddress,
  };
}

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const { cookieSecure, sessionTtlDays } = loadConfig();
  const common = {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: "lax" as const,
    path: "/",
  };
  res.cookie("hilball_access", accessToken, { ...common, maxAge: 15 * 60 * 1000 });
  res.cookie("hilball_refresh", refreshToken, {
    ...common,
    maxAge: sessionTtlDays * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookies(res: Response) {
  const { cookieSecure } = loadConfig();
  const common = { httpOnly: true, secure: cookieSecure, sameSite: "lax" as const, path: "/" };
  res.clearCookie("hilball_access", common);
  res.clearCookie("hilball_refresh", common);
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  const match = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}
