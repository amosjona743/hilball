import { Body, Controller, Get, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import type { AuthenticatedUser } from "../auth/auth.types";
import { RgService } from "./rg.service";

@ApiTags("responsible-gaming")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("responsible-gaming")
export class RgController {
  constructor(private readonly rg: RgService) {}

  @Get()
  @ApiOperation({ summary: "Get responsible-gaming limits and exclusion status" })
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.rg.getSettings(user.userId);
  }

  @Patch("limits")
  @ApiOperation({ summary: "Update voluntary loss / session limits (integer minor units)" })
  updateLimits(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.rg.updateLimits(user.userId, body);
  }

  @Post("self-exclusion")
  @ApiOperation({ summary: "Start cool-off or self-exclusion (cannot clear early)" })
  selfExclusion(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.rg.applySelfExclusion(user.userId, body);
  }
}
