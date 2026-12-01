import "server-only";
import nodemailer from "nodemailer";

/**
 * EMAIL — sent through Gmail (free, up to ~500 emails a day).
 *
 * Setup (see README): use a club Gmail account, turn on 2-Step
 * Verification, create an "App Password", and put it in .env.local as
 * SMTP_PASS. If SMTP_USER / SMTP_PASS are empty, emails are skipped
 * (the website still works).
 */
export const isEmailConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

// One shared connection ("pool"), reused for a batch of emails — gentler on Gmail's limits.
let cached: ReturnType<typeof nodemailer.createTransport> | null = null;
function transport() {
  cached ??= nodemailer.createTransport({
    pool: true,
    maxConnections: 2,
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465, // 465 = encrypted connection
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return cached;
}

export interface Attachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

/** Sends one email (optionally with files attached). Returns true if it was sent. Never throws. */
export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  html: string,
  attachments: Attachment[] = [],
): Promise<boolean> {
  if (!isEmailConfigured) return false;
  try {
    await transport().sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || "ISHRAE GVPCE Student Chapter"}" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
      attachments,
    });
    return true;
  } catch (err) {
    console.error("Email failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

/** Makes text safe to put inside HTML (stops someone's name breaking the email). */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
