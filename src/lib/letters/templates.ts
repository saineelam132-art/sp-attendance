/**
 * TEMPLATE HELPERS — default wording and {{placeholder}} filling.
 * (The same defaults are in the database, migration 0004. These copies are
 * used in demo mode and if the database row is ever missing.)
 */
import type { LetterKind, LetterTemplate } from "./types";

export const DEFAULT_TEMPLATES: Record<LetterKind, LetterTemplate> = {
  personal: {
    kind: "personal",
    eventId: null,
    salutation: "RESPECTED SIR/MADAM,",
    subject: "Request for grant of special attendance (On Duty)",
    body:
      "I, {{name}} ({{roll_no}}), a student of {{year}}, Semester {{semester}}, {{section}}, request you to kindly grant me special attendance for the dates given below. I am a member of the {{team_name}} and volunteered for “{{event_name}}” conducted by the ISHRAE Student Chapter. My presence was required for event-related work on these dates.\n\nThe details are provided below for your kind consideration.",
    closing: "Thanking you,\n\nYours faithfully,",
    showPresident: false,
    showFacultyAdvisor: false,
  },
  team: {
    kind: "team",
    eventId: null,
    salutation: "RESPECTED SIR,",
    subject: "Request for grant of special attendance to {{team_name}} volunteers",
    body:
      "I, {{coordinator_name}}, {{coordinator_title}} of the ISHRAE Student Chapter, request you to kindly grant special attendance to the students listed below. They are members of the {{team_name}} and volunteered for the recently conducted “{{event_name}}”. Their support was required for event-related work and coordination on the dates indicated.\n\nThe details of the volunteers are provided below for your kind consideration.",
    closing: "Thanking you,\n\nYours faithfully,",
    showPresident: false,
    showFacultyAdvisor: false,
  },
  section: {
    kind: "section",
    eventId: null,
    salutation: "RESPECTED SIR/MADAM,",
    subject: "Request for grant of special attendance to students of {{section}}",
    body:
      "On behalf of the ISHRAE Student Chapter, I request you to kindly grant special attendance to the following students of {{year}}, {{section}}. They volunteered for “{{event_name}}” conducted by the ISHRAE Student Chapter, and their presence was required for event-related work on the dates indicated.\n\nThe details are provided below for your kind consideration.",
    closing: "Thanking you,\n\nYours faithfully,",
    showPresident: false,
    showFacultyAdvisor: false,
  },
};

/** Which {{placeholders}} each kind of letter understands (shown in the template editor). */
export const PLACEHOLDERS: Record<LetterKind, { key: string; meaning: string }[]> = {
  personal: [
    { key: "name", meaning: "Volunteer's name" },
    { key: "roll_no", meaning: "Roll number" },
    { key: "branch", meaning: "Branch code, e.g. MECH" },
    { key: "branch_name", meaning: "Branch full name" },
    { key: "year", meaning: "e.g. 2nd Year" },
    { key: "semester", meaning: "I or II" },
    { key: "section", meaning: "Branch + section, e.g. MECH 1" },
    { key: "team_name", meaning: "Team" },
    { key: "event_name", meaning: "Event" },
    { key: "dates_and_sessions", meaning: "e.g. 29/10/26 (afternoon), 30/10/26" },
    { key: "total_days", meaning: "e.g. 2.5" },
    { key: "faculty_advisor_name", meaning: "Section's Faculty Advisor" },
    { key: "hod_name", meaning: "Branch HOD" },
    { key: "coordinator_name", meaning: "Who verified it" },
    { key: "issue_date", meaning: "Date on the letter" },
    { key: "reference_no", meaning: "Letter reference number" },
  ],
  team: [
    { key: "team_name", meaning: "Team" },
    { key: "coordinator_name", meaning: "Team coordinator (FROM)" },
    { key: "coordinator_title", meaning: "Their title" },
    { key: "event_name", meaning: "Event" },
    { key: "volunteer_count", meaning: "Number of volunteers" },
    { key: "faculty_advisor_name", meaning: "Chapter Faculty Advisor (TO)" },
    { key: "hod_name", meaning: "HOD (CC)" },
    { key: "issue_date", meaning: "Date on the letter" },
    { key: "reference_no", meaning: "Letter reference number" },
  ],
  section: [
    { key: "section", meaning: "Branch + section, e.g. MECH 1" },
    { key: "year", meaning: "e.g. 2nd Year" },
    { key: "branch", meaning: "Branch code" },
    { key: "branch_name", meaning: "Branch full name" },
    { key: "event_name", meaning: "Event" },
    { key: "volunteer_count", meaning: "Number of volunteers" },
    { key: "faculty_advisor_name", meaning: "Section's Faculty Advisor (TO)" },
    { key: "hod_name", meaning: "Branch HOD (CC)" },
    { key: "president_name", meaning: "Chapter President (FROM)" },
    { key: "president_title", meaning: "Their title" },
    { key: "issue_date", meaning: "Date on the letter" },
    { key: "reference_no", meaning: "Letter reference number" },
  ],
};

/**
 * Replaces {{key}} with values[key].
 * An empty value shows as [key] so a missing name is easy to spot.
 * Unknown placeholders are left exactly as typed.
 */
export function fillPlaceholders(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (whole, key: string) => {
    if (!(key in values)) return whole;
    const v = values[key];
    return v && v.trim() ? v : `[${key}]`;
  });
}

/** Body text → paragraphs (a blank line starts a new paragraph). */
export function toParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

/** Closing text → lines (an empty line stays as a small gap). */
export function toLines(text: string): string[] {
  return text.split("\n").map((l) => l.trim());
}

/** Placeholders that appear in a template but aren't known for this kind (to warn admins). */
export function unknownPlaceholders(text: string, kind: LetterKind): string[] {
  const known = new Set(PLACEHOLDERS[kind].map((p) => p.key));
  const found = [...text.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/g)].map((m) => m[1]);
  return [...new Set(found.filter((k) => !known.has(k)))];
}
