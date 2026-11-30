import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { RoundsService } from "./rounds.service";

@ApiTags("rounds")
@Controller("rounds")
export class RoundsController {
  constructor(private readonly rounds: RoundsService) {}

  @Get("current")
  @ApiOperation({ summary: "Get the current live round (public)" })
  getCurrent() {
    return this.rounds.getCurrent();
  }

  @Get("history")
  @ApiOperation({ summary: "Recent crashed / results rounds with revealed proofs" })
  getHistory(@Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 20;
    return this.rounds.getHistory(Number.isFinite(parsed) ? parsed : 20);
  }

  @Get("math-config")
  @ApiOperation({ summary: "Public mathematics config / RTP disclosure snapshot" })
  getMathConfig() {
    return this.rounds.getMathConfigPublic();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a round by id" })
  getById(@Param("id") id: string) {
    return this.rounds.getById(id);
  }
}
