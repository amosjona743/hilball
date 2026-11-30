import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedUser } from "../auth/auth.types";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { BetsService } from "./bets.service";

@ApiTags("bets")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("bets")
export class BetsController {
  constructor(private readonly bets: BetsService) {}

  @Get("mine")
  @ApiOperation({ summary: "List caller's DEMO bets (optional roundId filter)" })
  listMine(@CurrentUser() user: AuthenticatedUser, @Query("roundId") roundId?: string) {
    return this.bets.listMine(user.userId, roundId);
  }

  @Post()
  @ApiOperation({
    summary: "Place a DEMO bet during BETTING_OPEN (real-money disabled)",
  })
  place(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.bets.placeBet(user.userId, user.isDemoAccount, body);
  }

  @Post(":betId/cashout")
  @ApiOperation({
    summary: "Cash out a DEMO bet while RUNNING (server-authoritative multiplier)",
  })
  cashOut(@CurrentUser() user: AuthenticatedUser, @Param("betId") betId: string) {
    return this.bets.cashOut(user.userId, user.isDemoAccount, betId);
  }
}
