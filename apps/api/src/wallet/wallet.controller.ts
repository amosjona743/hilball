import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { WalletService } from "./wallet.service";

@ApiTags("wallet")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("wallet")
export class WalletController {
  constructor(private readonly wallets: WalletService) {}

  @Get("demo")
  @ApiOperation({
    summary: "Get FREE DEMO / VIRTUAL CREDITS wallet (isolated from real-money)",
  })
  getDemo(@CurrentUser() user: AuthenticatedUser) {
    return this.wallets.getDemoWalletPublic(user.userId);
  }

  @Post("demo/top-up")
  @ApiOperation({
    summary: "Credit VIRTUAL DEMO credits (idempotent). Real-money deposits stay disabled.",
  })
  topUp(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.wallets.topUpDemo(user.userId, body);
  }
}
