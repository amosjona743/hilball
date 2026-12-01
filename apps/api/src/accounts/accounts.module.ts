import { Module } from "@nestjs/common";
import { AccountsService } from "./accounts.service";

/**
 * Accounts service boundary — player account reads for admin / future account APIs.
 * Does not expose password hashes or refresh tokens.
 */
@Module({
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
