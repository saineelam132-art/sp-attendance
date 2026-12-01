/**
 * VOLUNTEER SUBMISSION CHECKS
 *
 * One function, validateSubmission(), checks everything a volunteer typed.
 * It runs in the browser (instant feedback) AND on the server (the final
 * word — browsers can be tricked, servers can't).
 *
 * It returns either { ok: true, value } with cleaned-up data, or
 * { ok: false, errors } where errors maps a field name to a message.
 */
import { daysOverlap, resolveDay, type AttendanceDay } from "./attendance";
import type { AppSettings, Branch, ClassSection, ClubEvent } from "./types";

/** One row of the "days worked" list, as typed in the form. */
export interface DayInput {
  date: string;
  sessionId: string;
  startTime: string; // only used for Custom
  endTime: string;
}

/** Everything the form sends (before checking). */
export interface SubmissionInput {
  fullName: string;
  rollNo: string;
  branchId: string;
  year: string;
  semester: string;
  section: string;
  email: string;
  phone: string;
  teamId: string;
  days: DayInput[];
  confirmed: boolean;
}

/** Clean, checked data, ready to save. */
export interface CleanSubmission {
  fullName: string;
  rollNo: string;
  branch: Branch;
  year: number;
  semester: number;
  section: ClassSection;
  email: string;
  phone: string;
  teamId: string;
  days: AttendanceDay[];
}

export type ValidationResult =
  | { ok: true; value: CleanSubmission }
  | { ok: false; errors: Record<string, string> };

/** Context the checks need: the event and the admin-managed lists. */
export interface ValidationContext {
  event: ClubEvent;
  branches: Branch[];
  sections: ClassSection[];
  settings: AppSettings;
}

/** "  k.  likitha   reddy " → "K. Likitha Reddy" spacing cleaned (letters kept as typed). */
export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

/** Roll numbers: capitals, no spaces. */
export function cleanRollNo(roll: string): string {
  return roll.replace(/\s+/g, "").toUpperCase();
}

/** "+91 98765 43210" / "098765-43210" → "9876543210" */
export function cleanPhone(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function validateSubmission(input: SubmissionInput, ctx: ValidationContext): ValidationResult {
  const errors: Record<string, string> = {};
  const { event } = ctx;

  // --- Name ---
  const fullName = cleanName(input.fullName);
  if (fullName.length < 3) errors.fullName = "Enter your full name";
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(fullName)) errors.fullName = "Use letters, spaces and dots only";
  else if (fullName.length > 80) errors.fullName = "Name is too long";

  // --- Roll number (pattern set by admins in Settings) ---
  const rollNo = cleanRollNo(input.rollNo);
  let rollRule: RegExp;
  try {
    rollRule = new RegExp(ctx.settings.rollNoPattern);
  } catch {
    rollRule = /^[A-Z0-9]{6,15}$/; // safety net if the admin's pattern is broken
  }
  if (!rollNo) errors.rollNo = "Enter your roll number";
  else if (!rollRule.test(rollNo)) errors.rollNo = `This doesn't look like a GVPCE roll number${ctx.settings.rollNoHint ? ` (${ctx.settings.rollNoHint})` : ""}`;

  // --- Branch / year / semester / section ---
  const branch = ctx.branches.find((b) => b.id === input.branchId && b.isActive);
  if (!branch) errors.branchId = "Choose your branch";

  const year = Number(input.year);
  if (!(year >= 1 && year <= 4)) errors.year = "Choose your year";

  const semester = Number(input.semester);
  if (semester !== 1 && semester !== 2) errors.semester = "Choose your semester";

  const section = ctx.sections.find((s) => s.branchId === input.branchId && s.year === year && s.section === input.section);
  if (!section && !errors.branchId && !errors.year) errors.section = "Choose your section";

  // --- Contact ---
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "Enter a valid email address";

  const phone = cleanPhone(input.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "Enter a 10-digit Indian mobile number";

  // --- Team ---
  if (!event.teams.some((t) => t.id === input.teamId)) errors.teamId = "Choose your team";

  // --- Days worked ---
  const days: AttendanceDay[] = [];
  if (input.days.length === 0) errors.days = "Add at least one day you worked";
  if (input.days.length > 31) errors.days = "Too many days — please check";
  input.days.forEach((d, i) => {
    const key = `day-${i}`;
    if (!d.date) return void (errors[key] = "Choose the date");
    if (d.date < event.workPeriodStart || d.date > event.workPeriodEnd) {
      return void (errors[key] = "This date is outside the event's volunteer work period");
    }
    const session = event.sessions.find((s) => s.id === d.sessionId);
    if (!session) return void (errors[key] = "Choose a session");
    if (session.isCustom) {
      if (!d.startTime || !d.endTime) return void (errors[key] = "Enter the start and end time");
      if (d.endTime <= d.startTime) return void (errors[key] = "End time must be after the start time");
    }
    const day = resolveDay(d.date, session, d.startTime, d.endTime)!;
    const clash = days.findIndex((other) => daysOverlap(day, other));
    if (clash >= 0) return void (errors[key] = `This overlaps with day ${clash + 1} — remove one of them`);
    days.push(day);
  });

  // --- Confirmation tick-box ---
  if (!input.confirmed) errors.confirmed = "Please confirm your details are correct";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { fullName, rollNo, branch: branch!, year, semester, section: section!, email, phone, teamId: input.teamId, days },
  };
}
