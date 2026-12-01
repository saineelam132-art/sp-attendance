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
import { getEventBySlug, isSubmissionOpen } from "@/lib/events";
import { getFormReferenceData } from "@/lib/reference-data";
import { allowRequest, TOO_MANY } from "@/lib/rate-limit";
import { newReferenceNo } from "@/lib/reference-no";
import { validateSubmission } from "@/lib/submission";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { daysForDb, readCertificate, readDays, sendConfirmationEmail, uploadCertificate } from "@/lib/volunteer-save";

export type SubmitResult = ActionResult & { referenceNo?: string; emailSent?: boolean; email?: string };

export async function submitAttendance(_prev: SubmitResult, formData: FormData): Promise<SubmitResult> {
  const text = (k: string) => String(formData.get(k) ?? "");

  // Hidden "website" box: people never see it, spam robots fill it in.
  if (text("website")) return { ok: false, message: "Something went wrong. Please try again." };

  // --- 1. Event + window ---
  const event = await getEventBySlug(text("eventSlug"));
  if (!event) return { ok: false, message: "This event no longer exists." };
  if (!isSubmissionOpen(event)) return { ok: false, message: "Submissions for this event are closed." };

  // At most 60 submissions an hour from one internet address (a whole class on college Wi-Fi is fine).
  if (!(await allowRequest("submit", 60, 3600))) return { ok: false, message: TOO_MANY };

  if (!isSupabaseConfigured) {
    return { ok: false, message: "Demo mode: the database isn't connected, so nothing was saved. Everything you typed passed the checks, though!" };
  }

  // --- 2. Field checks ---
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
      days: readDays(formData),
      confirmed: formData.get("confirmed") === "on",
    },
    { event, ...ref },
  );
  if (!checked.ok) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: checked.errors };
  const v = checked.value;

  const cert = readCertificate(formData);
  if (cert.error) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { certificate: cert.error } };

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

  const { error: daysErr } = await db.rpc("replace_attendance_days", { p_submission_id: submissionId, p_days: daysForDb(v.days) });
  if (daysErr) {
    await db.from("submissions").delete().eq("id", submissionId); // undo, so they can try again
    return { ok: false, message: `Sorry, we couldn't save your days. Please try again. (${daysErr.message})` };
  }

  // --- 4. Certificate upload (private bucket) ---
  let certNote = "";
  if (cert.file && !(await uploadCertificate(db, event.id, submissionId, cert.file))) {
    certNote = " (Your certificate couldn't be uploaded — that's okay, it's optional.)";
  }

  // --- 5. Confirmation email ---
  const emailSent = await sendConfirmationEmail({
    kind: "new",
    to: v.email,
    fullName: v.fullName,
    eventName: event.name,
    teamName: event.teams.find((t) => t.id === v.teamId)?.name ?? "",
    referenceNo,
    rollNo: v.rollNo,
    days: v.days,
  });

  return { ok: true, message: `Submitted!${certNote}`, referenceNo, emailSent, email: v.email };
}

function duplicateResult(): SubmitResult {
  return {
    ok: false,
    message:
      "You have already submitted attendance for this event with this roll number. To change it, use “Check status” with your roll number and the reference number from your confirmation email.",
    fieldErrors: { rollNo: "Already submitted for this event" },
  };
}
