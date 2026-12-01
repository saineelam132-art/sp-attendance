import "server-only";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { SUBMISSION_SELECT, toSubmission, type Submission } from "./submissions";

/**
 * STAFF: all submissions of one event that this staff member may see.
 * Uses the logged-in client, so the database security rules decide.
 */
export async function getEventSubmissions(eventId: string): Promise<Submission[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load submissions: ${error.message}`);
  return (data ?? []).map(toSubmission);
}

/** STAFF: one submission (null if it doesn't exist or this person may not see it). */
export async function getSubmissionForStaff(id: string): Promise<Submission | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("submissions").select(SUBMISSION_SELECT).eq("id", id).maybeSingle();
  return data ? toSubmission(data) : null;
}

/**
 * VOLUNTEER: find a submission by roll number + reference number.
 * Volunteers don't log in, so we use the secret-key client — but only
 * ever return a row when BOTH numbers match.
 */
export async function findSubmissionForVolunteer(rollNo: string, referenceNo: string): Promise<Submission | null> {
  const roll = rollNo.replace(/\s+/g, "").toUpperCase();
  const ref = referenceNo.replace(/\s+/g, "").toUpperCase();
  if (!roll || !/^ISH\d{2}-[A-Z0-9]{6}$/.test(ref)) return null;

  const { data } = await createAdminClient()
    .from("submissions")
    .select(SUBMISSION_SELECT)
    .eq("roll_no", roll)
    .eq("reference_no", ref)
    .maybeSingle();
  return data ? toSubmission(data) : null;
}
