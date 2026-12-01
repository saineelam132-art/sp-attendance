import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatDays, shortDate, totalDays, type AttendanceDay } from "./attendance";
import { escapeHtml, sendEmail } from "./email";
import { formatTime } from "./format";
import type { DayInput } from "./submission";

/**
 * Pieces shared by "submit attendance" and "edit my submission".
 */

/** The days list arrives as JSON text from the form. */
export function readDays(formData: FormData): DayInput[] {
  try {
    const parsed = JSON.parse(String(formData.get("days") ?? "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const MAX_CERT_BYTES = 2 * 1024 * 1024;
const CERT_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

/** The uploaded certificate (or null if none), plus an error message if it's not allowed. */
export function readCertificate(formData: FormData): { file: File | null; error?: string } {
  const cert = formData.get("certificate");
  if (!(cert instanceof File) || cert.size === 0) return { file: null };
  if (!CERT_TYPES[cert.type]) return { file: null, error: "Upload a PDF, JPG or PNG file" };
  if (cert.size > MAX_CERT_BYTES) return { file: null, error: "The file must be 2 MB or smaller" };
  return { file: cert };
}

/** Saves the certificate in the PRIVATE bucket. Returns true if it worked. */
export async function uploadCertificate(db: SupabaseClient, eventId: string, submissionId: string, file: File): Promise<boolean> {
  const path = `${eventId}/${submissionId}.${CERT_TYPES[file.type]}`;
  const { error } = await db.storage.from("certificates").upload(path, file, { contentType: file.type, upsert: true });
  if (error) return false;
  await db.from("submissions").update({ certificate_path: path }).eq("id", submissionId);
  return true;
}

/** Days in the shape the replace_attendance_days database function expects. */
export function daysForDb(days: AttendanceDay[]) {
  return days.map((d) => ({ ...d, overridden: false }));
}

/** "Thank you" email after submitting or editing. Returns true if sent. */
export async function sendConfirmationEmail(opts: {
  kind: "new" | "updated";
  to: string;
  fullName: string;
  eventName: string;
  teamName: string;
  referenceNo: string;
  rollNo: string;
  days: AttendanceDay[];
}): Promise<boolean> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const statusUrl = `${siteUrl}/check-status?roll=${encodeURIComponent(opts.rollNo)}&ref=${encodeURIComponent(opts.referenceNo)}`;
  const dayLines = opts.days.map((d) => `${shortDate(d.date)} — ${d.sessionLabel} (${formatTime(d.startTime)}–${formatTime(d.endTime)})`);
  const total = formatDays(totalDays(opts.days));
  const intro =
    opts.kind === "new"
      ? `Thank you for volunteering at "${opts.eventName}". We have received your attendance details.`
      : `Your attendance details for "${opts.eventName}" have been updated and sent for verification again.`;

  return sendEmail(
    opts.to,
    `${opts.kind === "new" ? "Volunteer attendance received" : "Volunteer attendance updated"} — ${opts.eventName} (Ref ${opts.referenceNo})`,
    [
      `Dear ${opts.fullName},`,
      "",
      intro,
      "",
      `Reference number: ${opts.referenceNo}`,
      `Team: ${opts.teamName}`,
      `Days: ${dayLines.join("; ")} (total ${total})`,
      "Status: Pending verification",
      "",
      `Check your status any time: ${statusUrl}`,
      "",
      "ISHRAE Student Chapter, GVPCE",
    ].join("\n"),
    `<p>Dear ${escapeHtml(opts.fullName)},</p>
     <p>${escapeHtml(intro)}</p>
     <p style="font-size:18px">Reference number: <strong>${opts.referenceNo}</strong></p>
     <p>Team: ${escapeHtml(opts.teamName)}<br>Days:<br>${dayLines.map(escapeHtml).join("<br>")}<br>Total: ${total} day(s)</p>
     <p>Status: <strong>Pending verification</strong></p>
     <p><a href="${statusUrl}">Check your status</a></p>
     <p>ISHRAE Student Chapter, GVPCE</p>`,
  );
}
