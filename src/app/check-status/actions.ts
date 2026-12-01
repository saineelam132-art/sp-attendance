"use server";

/**
 * VOLUNTEER EDITS THEIR OWN SUBMISSION ("fix and resubmit")
 *
 * Allowed only when:
 *   • the roll number + reference number match, and
 *   • the status is Pending or Rejected (not yet verified/approved), and
 *   • the event is not Closed.
 * After saving, the status goes back to "Pending verification".
 * The roll number can't be changed here (it's how we find the submission).
 */
import { getEventById } from "@/lib/events";
import { allowRequest, TOO_MANY } from "@/lib/rate-limit";
import { getFormReferenceData } from "@/lib/reference-data";
import { validateSubmission } from "@/lib/submission";
import { findSubmissionForVolunteer } from "@/lib/submissions-db";
import { createAdminClient } from "@/lib/supabase/admin";
import { daysForDb, readCertificate, readDays, sendConfirmationEmail, uploadCertificate } from "@/lib/volunteer-save";
import type { SubmitResult } from "../events/[slug]/submit/actions";

export async function updateMySubmission(_prev: SubmitResult, formData: FormData): Promise<SubmitResult> {
  const text = (k: string) => String(formData.get(k) ?? "");

  if (!(await allowRequest("edit", 60, 3600))) return { ok: false, message: TOO_MANY };
  const existing = await findSubmissionForVolunteer(text("originalRollNo"), text("referenceNo"));
  if (!existing) return { ok: false, message: "We couldn't find your submission. Check your roll number and reference number." };
  if (existing.status !== "pending" && existing.status !== "rejected") {
    return { ok: false, message: "Your submission has already been verified, so it can't be changed here. Please contact the event coordinator." };
  }
  const event = await getEventById(existing.eventId);
  if (!event || event.status === "closed") return { ok: false, message: "This event is closed, so submissions can't be changed." };

  const ref = await getFormReferenceData();
  const checked = validateSubmission(
    {
      fullName: text("fullName"),
      rollNo: existing.rollNo, // fixed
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
  const { data: updatedRows, error } = await db
    .from("submissions")
    .update({
      full_name: v.fullName,
      branch_id: v.branch.id,
      year: v.year,
      semester: v.semester,
      section: v.section.section,
      email: v.email,
      phone: v.phone,
      team_id: v.teamId,
      status: "pending", // back in the queue (also clears the rejection reason)
    })
    .eq("id", existing.id)
    .in("status", ["pending", "rejected"]) // in case a coordinator verified it a moment ago
    .select("id");
  if (error) return { ok: false, message: `Sorry, we couldn't save your changes. Please try again. (${error.message})` };
  if (!updatedRows?.length) return { ok: false, message: "Your submission was just verified, so it can't be changed now. Please contact the event coordinator." };

  const { error: daysErr } = await db.rpc("replace_attendance_days", { p_submission_id: existing.id, p_days: daysForDb(v.days) });
  if (daysErr) return { ok: false, message: `Sorry, we couldn't save your days. Please try again. (${daysErr.message})` };

  let certNote = "";
  if (cert.file && !(await uploadCertificate(db, event.id, existing.id, cert.file))) {
    certNote = " (Your certificate couldn't be uploaded — that's okay, it's optional.)";
  }

  const emailSent = await sendConfirmationEmail({
    kind: "updated",
    to: v.email,
    fullName: v.fullName,
    eventName: event.name,
    teamName: event.teams.find((t) => t.id === v.teamId)?.name ?? "",
    referenceNo: existing.referenceNo,
    rollNo: existing.rollNo,
    days: v.days,
  });

  return { ok: true, message: `Updated!${certNote}`, referenceNo: existing.referenceNo, emailSent, email: v.email };
}
