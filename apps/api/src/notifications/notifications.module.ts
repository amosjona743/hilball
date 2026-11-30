import { Global, Module } from "@nestjs/common";
import { ConsoleEmailProvider, EMAIL_PROVIDER } from "./email.provider";
import { SMS_PROVIDER, StubSmsProvider } from "./sms.provider";

@Global()
@Module({
  providers: [
    { provide: EMAIL_PROVIDER, useClass: ConsoleEmailProvider },
    { provide: SMS_PROVIDER, useClass: StubSmsProvider },
  ],
  exports: [EMAIL_PROVIDER, SMS_PROVIDER],
})
export class NotificationsModule {}
