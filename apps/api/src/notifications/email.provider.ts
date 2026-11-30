/**
 * Email delivery interface. Phase 2 ships a console/outbox stub —
 * no real SMTP is required yet. Swap the provider implementation later.
 */

export const EMAIL_PROVIDER = Symbol("EMAIL_PROVIDER");

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  /** Optional HTML body for future providers. */
  html?: string;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

/** Dev/stub provider: writes messages to an in-memory outbox and logs. */
export class ConsoleEmailProvider implements EmailProvider {
  readonly outbox: EmailMessage[] = [];

  async send(message: EmailMessage): Promise<void> {
    this.outbox.push(message);
    // eslint-disable-next-line no-console
    console.log(
      `[email:stub] to=${message.to} subject=${JSON.stringify(message.subject)} body=${JSON.stringify(message.text)}`,
    );
  }
}
