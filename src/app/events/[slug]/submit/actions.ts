"use server";

/**
 * SAVE A VOLUNTEER SUBMISSION
 *
 * Volunteers don't log in, so this action uses the secret-key client to
 * save. That makes the checks below very important:
 *   1. The event exists and its submission window is open right now.
 *   2. Every field passes validateSubmission() (same rules as the form).
 *   3. This roll number hasn't already submitted for this event.
 *   4. The certificate (optional) is a PDF/JPG/PNG under 2 MB.
 * Then we save, give a reference number, and email a confirmation.
 */
import type { ActionResult } from "@/lib/action-result";
import { formatDays, shortDate, totalDays } from "@/lib/attendance";
import { escapeHtml, sendEmail } from "@/lib/email";
import { getEventBySlug, isSubmissionOpen } from "@/lib/events";
import { formatTime } from "@/lib/format";
import { getFormReferenceData } from "@/lib/reference-data";
import { newReferenceNo } from "@/lib/reference-no";
import { validateSubmission, type DayInput } from "@/lib/submission";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type SubmitResult = ActionResult & { referenceNo?: string; emailSent?: boolean; email?: string };

const MAX_CERT_BYTES = 2 * 1024 * 1024;
const CERT_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

export async function submitAttendance(_prev: SubmitResult, formData: FormData): Promise<SubmitResult> {
  const text = (k: string) => String(formData.get(k) ?? "");

  // Hidden "website" box: people never see it, spam robots fill it in.
  if (text("website")) return { ok: false, message: "Something went wrong. Please try again." };

  // --- 1. Event + window ---
  const event = await getEventBySlug(text("eventSlug"));
  if (!event) return { ok: false, message: "This event no longer exists." };
  if (!isSubmissionOpen(event)) return { ok: false, message: "Submissions for this event are closed." };

  if (!isSupabaseConfigured) {
    return { ok: false, message: "Demo mode: the database isn't connected, so nothing was saved. Everything you typed passed the checks, though!" };
  }

  // --- 2. Field checks ---
  let days: DayInput[] = [];
  try {
    days = JSON.parse(text("days") || "[]");
  } catch {
    days = [];
  }
  const ref = await getFormReferenceData();
  const checked = validateSubmission(
    {
      fullName: text("fullName"),
      rollNo: text("rollNo"),
      branchId: text("branchId"),
      year: text("year"),
      semester: text("semester"),
      section: text("section"),
      email: text("email"),
      phone: text("phone"),
      teamId: text("teamId"),
      days,
      confirmed: formData.get("confirmed") === "on",
    },
    { event, ...ref },
  );
  if (!checked.ok) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: checked.errors };
  const v = checked.value;

  // --- Certificate (optional) ---
  const cert = formData.get("certificate");
  const hasCert = cert instanceof File && cert.size > 0;
  if (hasCert) {
    if (!CERT_TYPES[cert.type]) {
      return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { certificate: "Upload a PDF, JPG or PNG file" } };
    }
    if (cert.size > MAX_CERT_BYTES) {
      return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { certificate: "The file must be 2 MB or smaller" } };
    }
  }

  const db = createAdminClient();

  // --- 3. Duplicate check ---
  const { data: existing } = await db
    .from("submissions")
    .select("id")
    .eq("event_id", event.id)
    .eq("roll_no", v.rollNo)
    .maybeSingle();
  if (existing) return duplicateResult();

  // --- Save (try again with a new reference number if it happens to be taken) ---
  let referenceNo = "";
  let submissionId = "";
  for (let attempt = 0; attempt < 3 && !submissionId; attempt++) {
    referenceNo = newReferenceNo();
    const { data, error } = await db
      .from("submissions")
      .insert({
        reference_no: referenceNo,
        event_id: event.id,
        team_id: v.teamId,
        full_name: v.fullName,
        roll_no: v.rollNo,
        branch_id: v.branch.id,
        year: v.year,
        semester: v.semester,
        section: v.section.section,
        email: v.email,
        phone: v.phone,
      })
      .select("id")
      .single();
    if (!error) submissionId = data.id;
    else if (error.code === "23505" && error.message.includes("roll_no")) return duplicateResult();
    else if (error.code !== "23505") return { ok: false, message: `Sorry, we couldn't save your submission. Please try again. (${error.message})` };
  }
  if (!submissionId) return { ok: false, message: "Sorry, we couldn't save your submission. Please try again." };

  const { error: daysErr } = await db.from("attendance_days").insert(
    v.days.map((d) => ({
      submission_id: submissionId,
      work_date: d.date,
      session_label: d.sessionLabel,
      start_time: d.startTime,
      end_time: d.endTime,
      day_value: d.dayValue,
    })),
  );
  if (daysErr) {
    await db.from("submissions").delete().eq("id", submissionId); // undo, so they can try again
    return { ok: false, message: `Sorry, we couldn't save your days. Please try again. (${daysErr.message})` };
  }

  // --- 4. Certificate upload (private bucket) ---
  let certNote = "";
  if (hasCert) {
    const path = `${event.id}/${submissionId}.${CERT_TYPES[cert.type]}`;
    const { error } = await db.storage.from("certificates").upload(path, cert, { contentType: cert.type, upsert: true });
    if (error) certNote = " (Your certificate couldn't be uploaded — that's okay, it's optional.)";
    else await db.from("submissions").update({ certificate_path: path }).eq("id", submissionId);
  }

  // --- 5. Confirmation email ---
  const team = event.teams.find((t) => t.id === v.teamId)!;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const statusUrl = `${siteUrl}/check-status?roll=${encodeURIComponent(v.rollNo)}&ref=${encodeURIComponent(referenceNo)}`;
  const dayLines = v.days.map((d) => `${shortDate(d.date)} — ${d.sessionLabel} (${formatTime(d.startTime)}–${formatTime(d.endTime)})`);
  const emailSent = await sendEmail(
    v.email,
    `Volunteer attendance received — ${event.name} (Ref ${referenceNo})`,
    [
      `Dear ${v.fullName},`,
      "",
      `Thank you for volunteering at "${event.name}". We have received your attendance details.`,
      "",
      `Reference number: ${referenceNo}`,
      `Team: ${team.name}`,
      `Days: ${dayLines.join("; ")} (total ${formatDays(totalDays(v.days))})`,
      "Status: Pending verification",
      "",
      `Check your status any time: ${statusUrl}`,
      "",
      "ISHRAE Student Chapter, GVPCE",
    ].join("\n"),
    `<p>Dear ${escapeHtml(v.fullName)},</p>
     <p>Thank you for volunteering at <strong>${escapeHtml(event.name)}</strong>. We have received your attendance details.</p>
     <p style="font-size:18px">Reference number: <strong>${referenceNo}</strong></p>
     <p>Team: ${escapeHtml(team.name)}<br>Days:<br>${dayLines.map(escapeHtml).join("<br>")}<br>Total: ${formatDays(totalDays(v.days))} day(s)</p>
     <p>Status: <strong>Pending verification</strong></p>
     <p><a href="${statusUrl}">Check your status</a></p>
     <p>ISHRAE Student Chapter, GVPCE</p>`,
  );

  return {
    ok: true,
    message: `Submitted!${certNote}`,
    referenceNo,
    emailSent,
    email: v.email,
  };
}

function duplicateResult(): SubmitResult {
  return {
    ok: false,
    message:
      "You have already submitted attendance for this event with this roll number. To change it, use “Check status” with your roll number and the reference number from your confirmation email.",
    fieldErrors: { rollNo: "Already submitted for this event" },
  };
}
