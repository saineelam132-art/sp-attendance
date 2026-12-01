"use server";

/**
 * STAFF EDIT of a volunteer submission.
 * Uses the same checks as the volunteer form, plus coordinators may change
 * a day's value (½ or 1) by hand — that day is then marked "edited".
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireStaff } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { getEventById } from "@/lib/events";
import { getFormReferenceData } from "@/lib/reference-data";
import { validateSubmission, type DayInput } from "@/lib/submission";
import { getSubmissionForStaff } from "@/lib/submissions-db";
import { createClient } from "@/lib/supabase/server";

type DayRowInput = DayInput & { dayValue: "auto" | "0.5" | "1" };

export async function staffUpdateSubmission(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireStaff();
  if (staff.role === "faculty") return { ok: false, message: "Faculty accounts are read-only." };

  const text = (k: string) => String(formData.get(k) ?? "");
  const existing = await getSubmissionForStaff(text("submissionId"));
  if (!existing) return { ok: false, message: "Submission not found, or you're not a coordinator for this event." };
  const event = await getEventById(existing.eventId);
  if (!event) return { ok: false, message: "Event not found." };

  let rows: DayRowInput[] = [];
  try {
    rows = JSON.parse(text("days") || "[]");
  } catch {
    rows = [];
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
      days: rows,
      confirmed: true,
    },
    { event, ...ref },
  );
  if (!checked.ok) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: checked.errors };
  const v = checked.value;

  // validateSubmission keeps the days in the same order as the rows, so we can apply overrides by position.
  const days = v.days.map((d, i) => {
    const manual = rows[i]?.dayValue;
    const value = manual === "0.5" ? 0.5 : manual === "1" ? 1 : d.dayValue;
    return { ...d, dayValue: value, overridden: value !== d.dayValue };
  });

  const supabase = await createClient();
  const { error } = await supabase
    .from("submissions")
    .update({
      full_name: v.fullName,
      roll_no: v.rollNo,
      branch_id: v.branch.id,
      year: v.year,
      semester: v.semester,
      section: v.section.section,
      email: v.email,
      phone: v.phone,
      team_id: v.teamId,
    })
    .eq("id", existing.id);
  if (error) return { ok: false, message: friendlyDbError(error.message) };

  const { error: daysErr } = await supabase.rpc("replace_attendance_days", {
    p_submission_id: existing.id,
    p_days: days,
  });
  if (daysErr) return { ok: false, message: friendlyDbError(daysErr.message) };

  await logActivity(staff, "submission.edit", "submission", existing.id, `Edited ${v.fullName}'s submission (${existing.referenceNo})`);
  revalidatePath(`/admin/review/${existing.eventId}`);
  redirect(`/admin/review/${existing.eventId}/${existing.id}?saved=1`);
}
