import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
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

  @Get("overview")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("health:read", "users:read", "rounds:read", "finance:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Operational overview stats from DB (never fabricated)" })
  overview() {
    return this.admin.getOverview();
  }

  @Get("users")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("users:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List player accounts (RBAC: users:read)" })
  listUsers(@Query("limit") limit?: string) {
    return this.admin.listUsers(parseLimit(limit, 50));
  }

  @Get("users/:userId")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("users:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get one player account" })
  getUser(@Param("userId") userId: string) {
    return this.admin.getUser(userId);
  }

  @Get("kyc")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("kyc:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "KYC / verification status list" })
  listKyc(@Query("limit") limit?: string, @Query("status") status?: string) {
    return this.admin.listKyc(parseLimit(limit, 50), status);
  }

  @Patch("kyc/:userId")
  @HttpCode(200)
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("kyc:write")
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Update KYC status notes (does not enable real money)",
  })
  updateKyc(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Param("userId") userId: string,
    @Body() body: unknown,
  ) {
    return this.admin.updateKyc(admin.adminUserId, userId, body);
  }

  @Get("records/wallets")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("records:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Wallet records" })
  wallets(@Query("limit") limit?: string) {
    return this.admin.listWallets(parseLimit(limit, 50));
  }

  @Get("records/ledger")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("records:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Ledger records (DEMO virtual; real rails not activated)" })
  ledger(@Query("limit") limit?: string) {
    return this.admin.listLedger(parseLimit(limit, 50));
  }

  @Get("records/deposits-withdrawals")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("records:read")
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Deposit/withdrawal view — real rails unavailable / not activated",
  })
  depositsWithdrawals(@Query("limit") limit?: string) {
    return this.admin.listDepositWithdrawalRecords(parseLimit(limit, 50));
  }

  @Get("records/bets")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("records:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Betting records" })
  bets(@Query("limit") limit?: string) {
    return this.admin.listBets(parseLimit(limit, 50));
  }

  @Get("rounds")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("rounds:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List recent rounds (RBAC: rounds:read)" })
  listRounds(@Query("limit") limit?: string) {
    return this.admin.listRounds(parseLimit(limit, 50));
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

  @Get("finance/report")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("finance:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Financial report: stakes, payouts, DEMO GGR" })
  financeReport() {
    return this.admin.getFinanceReport();
  }

  @Get("support/tickets")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("support:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List support tickets" })
  supportTickets(@Query("limit") limit?: string, @Query("status") status?: string) {
    return this.admin.listSupportTickets(parseLimit(limit, 50), status);
  }

  @Get("support/tickets/:ticketId")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("support:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get support ticket + messages" })
  supportTicket(@Param("ticketId") ticketId: string) {
    return this.admin.getSupportTicket(ticketId);
  }

  @Patch("support/tickets/:ticketId")
  @HttpCode(200)
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("support:write")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update ticket status / reply (no money mutation)" })
  updateSupportTicket(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Param("ticketId") ticketId: string,
    @Body() body: unknown,
  ) {
    return this.admin.updateSupportTicket(admin.adminUserId, ticketId, body);
  }

  @Get("compliance/rg")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("compliance:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Responsible-gaming snapshot (RBAC: compliance:read)" })
  compliance(@Query("limit") limit?: string) {
    return this.admin.listComplianceSnapshot(parseLimit(limit, 50));
  }

  @Get("health")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("health:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "System health + service contracts" })
  health() {
    return this.admin.getHealth();
  }

  @Get("audit")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("audit:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Security / audit log (append-only read)" })
  audit(@Query("limit") limit?: string, @Query("action") action?: string) {
    return this.admin.listAudit(parseLimit(limit, 50), action);
  }

  @Get("settings")
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("settings:read")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Authorized settings + forbidden outcome/balance mutations" })
  settings() {
    return this.admin.getSettings();
  }

  @Patch("settings")
  @HttpCode(200)
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @RequireAdminPermissions("settings:write")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update authorized settings only (e.g. rounds.paused)" })
  updateSettings(@CurrentAdmin() admin: AuthenticatedAdmin, @Body() body: unknown) {
    return this.admin.updateSettings(admin.adminUserId, body);
  }
}

function parseLimit(limit: string | undefined, fallback: number): number {
  if (!limit) return fallback;
  const parsed = Number(limit);
  return Number.isFinite(parsed) ? parsed : fallback;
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
