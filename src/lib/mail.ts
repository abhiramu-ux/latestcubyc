import "server-only";
import nodemailer from "nodemailer";

/** Sends through the team Gmail (app password). Without the two env vars it does nothing and says so. */
export async function sendMail(to: string, subject: string, html: string, text?: string): Promise<{ sent: boolean; reason?: string }> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return { sent: false, reason: "GMAIL_USER and GMAIL_APP_PASSWORD are not set" };
  const t = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  await t.sendMail({ from: `CUBYC Sponsorship <${user}>`, to, subject, html, text });
  return { sent: true };
}

export function cronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && req.headers.get("authorization") === `Bearer ${secret}`;
}
