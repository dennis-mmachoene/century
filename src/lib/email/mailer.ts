import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { getEnv, isEmailEnabled } from "@/lib/env";
import { logError } from "@/lib/log";

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  const env = getEnv();
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    // Port 465 uses TLS from the start; other ports must upgrade with STARTTLS.
    secure: env.SMTP_PORT === 465,
    requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

/**
 * Sends one email. Never throws: a failure is logged without the address or
 * the content, and reported as `false`.
 *
 * Without SMTP settings in development, the email is printed to the terminal
 * instead, so links can be tested locally. Production always has SMTP (the
 * app refuses to start without it).
 */
export async function sendEmail(email: Email): Promise<boolean> {
  const env = getEnv();
  if (!isEmailEnabled()) {
    if (env.NODE_ENV === "development") {
      console.warn(`\n[email] (dev, not sent) ${email.subject}\n${email.text}\n`);
      return true;
    }
    void logError("email", "smtp not configured");
    return false;
  }
  try {
    await getTransporter().sendMail({
      from: env.MAIL_FROM ?? `Century by Open Air <${env.SMTP_USER}>`,
      to: email.to,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
    return true;
  } catch (err) {
    void logError("email", "send failed", err);
    return false;
  }
}
