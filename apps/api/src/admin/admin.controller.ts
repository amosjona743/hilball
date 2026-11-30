import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { loadConfig } from "@hilball/configuration";
import type { Request, Response } from "express";
import { AdminJwtGuard } from "./admin-jwt.guard";
import { AdminRolesGuard, RequireAdminPermissions } from "./admin-roles.guard";
import { AdminService } from "./admin.service";
import { CurrentAdmin } from "./current-admin.decorator";
import type { AuthenticatedAdmin } from "./admin.types";

@ApiTags("admin")
@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Post("auth/login")
  @HttpCode(200)
  @ApiOperation({ summary: "Admin login (separate from player auth)" })
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.admin.login(body, metaFrom(req));
    setAdminCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
    return result;
  }

  @Post("auth/logout")
  @HttpCode(200)
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Revoke current admin session" })
  async logout(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.admin.logout(admin.sessionId, admin.adminUserId);
    clearAdminCookies(res);
    return result;
  }

  @Get("auth/me")
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Current admin profile + permissions" })
  me(@CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.admin.me(admin.adminUserId);
  }

  @Get("rounds")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("rounds:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List recent rounds (RBAC: rounds:read)" })
  listRounds(@Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 50;
    return this.admin.listRounds(Number.isFinite(parsed) ? parsed : 50);
  }

  @Get("rounds/pause")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("rounds:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Read rounds pause flag" })
  getPause() {
    return this.admin.getPauseState();
  }

  @Post("rounds/pause")
  @HttpCode(200)
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("rounds:pause")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Pause or resume new rounds (RBAC: rounds:pause)" })
  setPause(@CurrentAdmin() admin: AuthenticatedAdmin, @Body() body: unknown) {
    return this.admin.setPauseState(admin.adminUserId, body);
  }

  @Get("finance/summary")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("finance:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "DEMO-only finance read aggregates (RBAC: finance:read)" })
  financeSummary() {
    return this.admin.getFinanceSummary();
  }

  @Get("compliance/rg")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("compliance:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Responsible-gaming snapshot (RBAC: compliance:read)" })
  compliance(@Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 50;
    return this.admin.listComplianceSnapshot(Number.isFinite(parsed) ? parsed : 50);
  }
}

function metaFrom(req: Request) {
  return {
    userAgent: req.headers["user-agent"],
    ipAddress: req.ip,
  };
}

function setAdminCookies(res: Response, accessToken: string, refreshToken: string): void {
  const { cookieSecure } = loadConfig();
  const common = {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: "lax" as const,
    path: "/",
  };
  res.cookie("hilball_admin_access", accessToken, { ...common, maxAge: 15 * 60 * 1000 });
  res.cookie("hilball_admin_refresh", refreshToken, {
    ...common,
    maxAge: 14 * 24 * 60 * 60 * 1000,
  });
}

function clearAdminCookies(res: Response): void {
  res.clearCookie("hilball_admin_access", { path: "/" });
  res.clearCookie("hilball_admin_refresh", { path: "/" });
}
