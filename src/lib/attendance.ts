/**
 * ATTENDANCE RULES — shared by the volunteer form (in the browser), the
 * server (when saving) and the letters. Keeping them in one file means the
 * preview and the final letter always agree.
 */
import type { SessionPreset } from "./types";

/** One day a volunteer worked, after the session has been worked out. */
export interface AttendanceDay {
  date: string; // "2026-10-30"
  sessionLabel: string; // "Afternoon"
  startTime: string; // "12:00"
  endTime: string; // "15:30"
  dayValue: number; // 0.5 or 1
}

/** "09:00" → minutes since midnight (540). */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Custom sessions: under 4 hours = ½ day, 4 hours or more = 1 day.
 * (A coordinator can change it by hand while verifying.)
 */
export function customDayValue(startTime: string, endTime: string): 0.5 | 1 {
  return toMinutes(endTime) - toMinutes(startTime) >= 4 * 60 ? 1 : 0.5;
}

/**
 * Turns what the volunteer picked into a full attendance day.
 * Returns null if something is missing (e.g. Custom without times).
 */
export function resolveDay(
  date: string,
  session: SessionPreset | undefined,
  customStart?: string,
  customEnd?: string,
): AttendanceDay | null {
  if (!date || !session) return null;
  if (session.isCustom) {
    if (!customStart || !customEnd || customEnd <= customStart) return null;
    return { date, sessionLabel: session.label, startTime: customStart, endTime: customEnd, dayValue: customDayValue(customStart, customEnd) };
  }
  return {
    date,
    sessionLabel: session.label,
    startTime: session.startTime!,
    endTime: session.endTime!,
    dayValue: session.dayValue ?? 1,
  };
}

/** Do two days clash? (Same date and the times overlap. 9–12 and 12–3:30 do NOT overlap.) */
export function daysOverlap(a: AttendanceDay, b: AttendanceDay): boolean {
  return a.date === b.date && toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
}

/** Sort by date, then start time. */
export function sortDays<T extends { date: string; startTime: string }>(days: T[]): T[] {
  return [...days].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
}

/** Total days, e.g. 2.5 */
export function totalDays(days: { dayValue: number }[]): number {
  return days.reduce((sum, d) => sum + d.dayValue, 0);
}

/** 2.5 → "2.5", 3 → "3" (as in the reference letter). */
export function formatDays(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/* ------------------- wording used on letters ------------------- */

/** "2026-10-30" → "30/10/26" (the format in the Faculty Advisor's sample letter) */
export function shortDate(day: string): string {
  const [y, m, d] = day.split("-");
  return `${d}/${m}/${y.slice(2)}`;
}

/** 2 → "2nd Year" */
export function yearLabel(year: number): string {
  const suffix = ["th", "st", "nd", "rd"][year] ?? "th";
  return `${year}${suffix} Year`;
}

/** 1 → "I", 2 → "II" */
export function semesterLabel(sem: number): string {
  return sem === 2 ? "II" : "I";
}

/** ("MECH", "1") → "MECH 1" — the ONE format used on every letter. */
export function branchSection(branchCode: string, section: string): string {
  return `${branchCode} ${section}`.trim();
}
