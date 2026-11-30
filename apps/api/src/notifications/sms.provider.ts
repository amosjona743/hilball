/**
 * Phone / SMS verification stub interface.
 * Phase 2 does not send SMS; wire a provider when needed.
 */

export const SMS_PROVIDER = Symbol("SMS_PROVIDER");

export interface SmsMessage {
  to: string;
  body: string;
}

export interface SmsProvider {
  send(message: SmsMessage): Promise<void>;
}

export class StubSmsProvider implements SmsProvider {
  readonly outbox: SmsMessage[] = [];

  async send(message: SmsMessage): Promise<void> {
    this.outbox.push(message);
    // eslint-disable-next-line no-console
    console.log(`[sms:stub] to=${message.to} body=${JSON.stringify(message.body)}`);
  }
}
