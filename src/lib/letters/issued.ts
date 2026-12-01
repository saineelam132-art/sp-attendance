import "server-only";
import { createAdminClient } from "../supabase/admin";
import { createClient } from "../supabase/server";
import type { LetterDoc, LetterKind } from "./types";

/** A letter as saved in the "letters" table. */
export interface IssuedLetter {
  id: string;
  referenceNo: string;
  kind: LetterKind;
  eventId: string;
  submissionId: string | null;
  teamId: string | null;
  /** Section letters: which class */
  branchId: string | null;
  year: number | null;
  section: string | null;
  title: string;
  content: LetterDoc;
  publicSummary: Record<string, unknown>;
  isCurrent: boolean;
  replacedByRef: string | null;
  issuedAt: string;
  issuedByName: string;
  emailedAt: string | null;
  emailedTo: string | null;
  /** Digital approval by a Faculty Advisor account (or null). */
  facultyApproval: { name: string; at: string } | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- database rows arrive untyped */
function toIssued(row: any): IssuedLetter {
  return {
    id: row.id,
    referenceNo: row.reference_no,
    kind: row.kind,
    eventId: row.event_id,
    submissionId: row.submission_id,
    teamId: row.team_id,
    branchId: row.branch_id,
    year: row.year,
    section: row.section,
    title: row.title,
    content: row.content,
    publicSummary: row.public_summary,
    isCurrent: row.is_current,
    replacedByRef: row.replacement?.reference_no ?? null,
    issuedAt: row.issued_at,
    issuedByName: row.issued_by_name,
    emailedAt: row.emailed_at ?? null,
    emailedTo: row.emailed_to ?? null,
    facultyApproval: row.faculty_approved_at ? { name: row.faculty_approved_name ?? "", at: row.faculty_approved_at } : null,
  };
}

// "replacement" = the newer letter that replaced this one (a link to the same table).
const SELECT = "*, replacement:replaced_by(reference_no)";

/** Any letter by reference number — server use only (verification page, access checks). */
export async function findLetterByRef(referenceNo: string): Promise<IssuedLetter | null> {
  const ref = referenceNo.trim().toUpperCase();
  if (!/^LTR\d{2}-[A-Z0-9]{6}$/.test(ref)) return null;
  const { data } = await createAdminClient().from("letters").select(SELECT).eq("reference_no", ref).maybeSingle();
  return data ? toIssued(data) : null;
}

/** Current letters of one event that this staff member may see (database rules decide). */
export async function getEventLetters(eventId: string): Promise<IssuedLetter[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("letters").select(SELECT).eq("event_id", eventId).eq("is_current", true).order("issued_at");
  return (data ?? []).map(toIssued);
}

/** The volunteer's current personal letter (server use only — caller must check roll + reference first). */
export async function getCurrentPersonalLetter(submissionId: string): Promise<IssuedLetter | null> {
  const { data } = await createAdminClient()
    .from("letters")
    .select(SELECT)
    .eq("submission_id", submissionId)
    .eq("kind", "personal")
    .eq("is_current", true)
    .maybeSingle();
  return data ? toIssued(data) : null;
}

/**
 * The letter ready to draw: its frozen content, plus the Faculty Advisor's
 * digital approval line if it has been approved since issuing.
 */
export function letterForRendering(letter: IssuedLetter) {
  if (!letter.facultyApproval) return letter.content;
  const when = new Date(letter.facultyApproval.at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  return {
    ...letter.content,
    approvalNote: `Digitally approved by ${letter.facultyApproval.name}, Faculty Advisor, on ${when}.`,
  };
}
