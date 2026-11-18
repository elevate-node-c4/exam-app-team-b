import { env } from "../../config/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  sendEmail(message: EmailMessage): Promise<void>;
}

export class ConsoleEmailSender implements EmailSender {
  public async sendEmail(message: EmailMessage): Promise<void> {
    if (env.NODE_ENV !== "production") {
      // Dev/test adapter: logs delivery notice + message text for local OTP testing.
      console.info(
        `[EmailSender:dev] to=${message.to} subject="${message.subject}" body="${message.text}"`,
      );
      return;
    }

    console.info(`[EmailSender] dispatched subject="${message.subject}"`);
  }
}
