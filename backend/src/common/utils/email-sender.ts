import crypto from "node:crypto";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../../config/env";
import { InternalServerError } from "../errors/app-error";
import { buildPasswordResetEmailHtml } from "../template/password-reset-email.template";

const ELEVATE_LOGO_CID = "elevate-logo@elevate";
const ELEVATE_LOGO_PATH = path.resolve(
  __dirname,
  "../template/assets/elevate_logo.png",
);

export interface SendPasswordResetOtpInput {
  to: string;
  firstName: string;
  otp: string;
  expiresInMinutes: number;
}

/** Contract injected into AuthService so unit tests never send real emails. */
export interface EmailSender {
  sendPasswordResetOtp(input: SendPasswordResetOtpInput): Promise<void>;
}

export class NodemailerEmailSender implements EmailSender {
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (this.transporter) {
      return this.transporter;
    }

    const hasSmtpConfig =
      Boolean(env.SMTP_HOST || env.SMTP_SERVICE) &&
      Boolean(env.SMTP_USER && env.SMTP_PASS);

    if (!hasSmtpConfig) {
      return null;
    }

    this.transporter = nodemailer.createTransport({
      ...(env.SMTP_SERVICE ? { service: env.SMTP_SERVICE } : {}),
      ...(env.SMTP_HOST ? { host: env.SMTP_HOST } : {}),
      ...(env.SMTP_PORT !== undefined ? { port: env.SMTP_PORT } : {}),
      ...(env.SMTP_SECURE !== undefined ? { secure: env.SMTP_SECURE } : {}),
      auth: {
        user: env.SMTP_USER as string,
        pass: env.SMTP_PASS as string,
      },
    });

    return this.transporter;
  }

  public async sendPasswordResetOtp(
    input: SendPasswordResetOtpInput,
  ): Promise<void> {
    const transporter = this.getTransporter();

    if (!transporter) {
      if (env.NODE_ENV === "production") {
        throw new InternalServerError(
          "Email delivery service is not configured",
          "EMAIL_SERVICE_UNAVAILABLE",
        );
      }
      // Local dev fallback: print the OTP in the server terminal so you can test Steps 2 & 3.
      console.info(
        `[DEV EMAIL] Password reset OTP for ${input.to}: ${input.otp} (expires in ${input.expiresInMinutes}m)`,
      );
      return;
    }

    const clientOrigin = env.CLIENT_ORIGIN.replace(/\/$/, "");
    const resetLink = `${clientOrigin}/verify-code?email=${encodeURIComponent(input.to)}`;

    await transporter.sendMail({
      from: env.SMTP_FROM ?? env.SMTP_USER ?? "no-reply@elevate.local",
      to: input.to,
      subject: "Your Elevate password reset code",
      headers: {
        // Prevents Gmail from grouping repeated reset emails and collapsing the footer behind "..."
        "X-Entity-Ref-ID": crypto.randomUUID(),
      },
      text: `Hi ${input.firstName},\n\nYour password reset code is: ${input.otp}\nReset page: ${resetLink}\nIt expires in ${input.expiresInMinutes} minutes.\n\nIf you did not request this, you can safely ignore this email.`,
      html: buildPasswordResetEmailHtml({
        firstName: input.firstName,
        otp: input.otp,
        resetLink,
        expiryMinutes: input.expiresInMinutes,
        logoUrl: `cid:${ELEVATE_LOGO_CID}`,
        sentAtIso: new Date().toISOString(),
      }),
      attachments: [
        {
          filename: "elevate_logo.png",
          path: ELEVATE_LOGO_PATH,
          cid: ELEVATE_LOGO_CID,
          contentDisposition: "inline",
        },
      ],
    });
  }
}

export const emailSender: EmailSender = new NodemailerEmailSender();
