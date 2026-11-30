import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { HistoryService } from "./history.service";

@ApiTags("history")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("history")
export class HistoryController {
  constructor(private readonly history: HistoryService) {}

  @Get("bets")
  @ApiOperation({ summary: "Authenticated player bet history (DEMO path)" })
  getBets(@CurrentUser() user: AuthenticatedUser, @Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 50;
    return this.history.getBetHistory(user.userId, Number.isFinite(parsed) ? parsed : 50);
  }

  @Get("ledger")
  @ApiOperation({ summary: "Authenticated player ledger history (DEMO wallets)" })
  getLedger(@CurrentUser() user: AuthenticatedUser, @Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 50;
    return this.history.getLedgerHistory(user.userId, Number.isFinite(parsed) ? parsed : 50);
  }
}
