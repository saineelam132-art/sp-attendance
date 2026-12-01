/**
 * SUBMISSIONS — the shape of a volunteer submission as staff see it, and
 * the "warnings" shown to coordinators.
 *
 * Safe for browser code (no database calls here). The database loaders
 * are in submissions-db.ts.
 */
import { daysOverlap, sortDays, totalDays, type AttendanceDay } from "./attendance";
import type { ClassSection, ClubEvent, SessionPreset } from "./types";
import type { SubmissionStatus } from "@/components/StatusBadge";

export interface SubmissionDay extends AttendanceDay {
  id: string;
  /** true if a coordinator changed the ½ / 1 value by hand */
  overridden: boolean;
}

export interface Submission {
  id: string;
  referenceNo: string;
  eventId: string;
  fullName: string;
  rollNo: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  hodName: string;
  year: number;
  semester: number;
  section: string;
  email: string;
  phone: string;
  teamId: string;
  teamName: string;
  status: SubmissionStatus;
  rejectionReason: string | null;
  certificatePath: string | null;
  verifiedByName: string | null;
  createdAt: string;
  updatedAt: string;
  days: SubmissionDay[];
  totalDays: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- database rows arrive untyped */
/** Database row (with embedded team, branch, verifier and days) → Submission */
export function toSubmission(row: any): Submission {
  const days: SubmissionDay[] = sortDays(
    (row.attendance_days ?? []).map((d: any) => ({
      id: d.id,
      date: d.work_date,
      sessionLabel: d.session_label,
      startTime: String(d.start_time).slice(0, 5),
      endTime: String(d.end_time).slice(0, 5),
      dayValue: Number(d.day_value),
      overridden: d.day_value_overridden,
    })),
  );
  return {
    id: row.id,
    referenceNo: row.reference_no,
    eventId: row.event_id,
    fullName: row.full_name,
    rollNo: row.roll_no,
    branchId: row.branch_id,
    branchCode: row.branches?.code ?? "",
    branchName: row.branches?.name ?? "",
    hodName: row.branches?.hod_name ?? "",
    year: row.year,
    semester: row.semester,
    section: row.section,
    email: row.email,
    phone: row.phone,
    teamId: row.team_id,
    teamName: row.teams?.name ?? "",
    status: row.status,
    rejectionReason: row.rejection_reason,
    certificatePath: row.certificate_path,
    verifiedByName: row.verifier?.full_name ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    days,
    totalDays: totalDays(days),
  };
}

/** The columns to load for a submission, with its team, branch, verifier and days. */
export const SUBMISSION_SELECT =
  "*, teams(name), branches(code, name, hod_name), verifier:profiles!submissions_verified_by_fkey(full_name), attendance_days(*)";

/**
 * Things a coordinator should double-check before verifying.
 * (The form already blocks most of these, but data can change later —
 * e.g. an admin shortens the work period, or a coordinator edits days.)
 */
export function submissionWarnings(s: Submission, event: ClubEvent, sections: ClassSection[]): string[] {
  const warnings: string[] = [];
  if (s.days.length === 0) warnings.push("No days entered");
  for (const d of s.days) {
    if (d.date < event.workPeriodStart || d.date > event.workPeriodEnd) {
      warnings.push(`${d.date} is outside the work period`);
    }
  }
  s.days.forEach((a, i) =>
    s.days.slice(i + 1).forEach((b) => {
      if (daysOverlap(a, b)) warnings.push(`Overlapping times on ${a.date}`);
    }),
  );
  const cls = sections.find((c) => c.branchId === s.branchId && c.year === s.year && c.section === s.section);
  if (!cls) warnings.push(`${s.branchCode} ${s.section} (year ${s.year}) is not in the section list`);
  else if (!cls.facultyAdvisorName) warnings.push(`No Faculty Advisor set for ${s.branchCode} ${s.section}, year ${s.year}`);
  if (!s.hodName) warnings.push(`No HOD name set for ${s.branchCode}`);
  return warnings;
}

/**
 * Saved days → rows for the edit forms. Each day is matched to the event's
 * session with the same name and times; if none matches (e.g. a session was
 * renamed), it becomes a Custom row with the saved times.
 */
export function daysToFormRows(days: SubmissionDay[], sessions: SessionPreset[]) {
  const custom = sessions.find((s) => s.isCustom);
  return days.map((d) => {
    const preset = sessions.find(
      (s) => !s.isCustom && s.label === d.sessionLabel && s.startTime === d.startTime && s.endTime === d.endTime,
    );
    const useCustom = !preset;
    return {
      date: d.date,
      sessionId: preset?.id ?? custom?.id ?? "",
      startTime: useCustom ? d.startTime : "",
      endTime: useCustom ? d.endTime : "",
      dayValue: d.dayValue,
      overridden: d.overridden,
    };
  });
}
