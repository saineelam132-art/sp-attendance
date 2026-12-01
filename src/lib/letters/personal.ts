/**
 * PERSONAL LETTER — the content of one volunteer's On-Duty letter.
 *
 * This file only decides the WORDS. The live preview (HTML) and, in
 * Phase 5, the PDF and Word files all draw the same data, so they match.
 * Format follows the Faculty Advisor's sample: FROM / Date / TO / CC /
 * salutation / subject / paragraph / table / closing.
 */
import {
  branchSection,
  formatDays,
  semesterLabel,
  shortDate,
  sortDays,
  totalDays,
  yearLabel,
  type AttendanceDay,
} from "../attendance";
import { formatTime } from "../format";

export const COLLEGE_LINE = "Gayatri Vidya Parishad College of Engineering (Autonomous)";

export interface PersonalLetterInput {
  fullName: string;
  rollNo: string;
  branchCode: string;
  branchName: string;
  year: number;
  semester: number;
  section: string;
  teamName: string;
  eventName: string;
  facultyAdvisorName: string;
  hodName: string;
  days: AttendanceDay[];
  /** Date printed on the letter, "YYYY-MM-DD" */
  issueDate: string;
  referenceNo?: string;
  /** Filled in once a coordinator verifies the submission. */
  verifiedByName?: string;
}

export interface LetterTableRow {
  sNo: number;
  date: string;
  session: string;
  days: string;
}

export interface PersonalLetter {
  from: string[];
  date: string;
  to: string[];
  cc: string[];
  salutation: string;
  subject: string;
  paragraphs: string[];
  table: LetterTableRow[];
  totalDays: string;
  closing: string[];
  verifiedBy: string;
  referenceNo: string;
}

/** Shown in the preview while a field is still empty, e.g. "[Your name]". */
const or = (value: string | undefined, placeholder: string) => (value && value.trim() ? value.trim() : `[${placeholder}]`);

/** "2026-12-01" → "December 1, 2026" (as in the sample letter) */
export function letterDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildPersonalLetter(input: PersonalLetterInput): PersonalLetter {
  const name = or(input.fullName, "Your name");
  const roll = or(input.rollNo, "Roll number");
  const year = input.year ? yearLabel(input.year) : "[Year]";
  const sem = input.semester ? `Semester ${semesterLabel(input.semester)}` : "[Semester]";
  const cls = input.branchCode && input.section ? branchSection(input.branchCode, input.section) : "[Branch & Section]";
  const team = or(input.teamName, "Team");
  const days = sortDays(input.days);

  return {
    from: [name, `${roll}, ${year}, ${cls}`, COLLEGE_LINE],
    date: letterDate(input.issueDate),
    to: [
      or(input.facultyAdvisorName, "Faculty Advisor's name"),
      `Faculty Advisor, ${year} ${cls}`,
      COLLEGE_LINE,
    ],
    cc: [
      or(input.hodName, "HOD's name"),
      `HOD, Department of ${or(input.branchName, "Branch")}`,
      COLLEGE_LINE,
    ],
    salutation: "RESPECTED SIR/MADAM,",
    subject: "REQUEST FOR GRANT OF SPECIAL ATTENDANCE (ON DUTY)",
    paragraphs: [
      `I, ${name} (${roll}), a student of ${year}, ${sem}, ${cls}, request you to kindly grant me special attendance for the dates given below. I am a member of the ${team} and volunteered for “${or(input.eventName, "Event")}” conducted by the ISHRAE Student Chapter. My presence was required for event-related work on these dates.`,
      "The details are provided below for your kind consideration.",
    ],
    table: days.map((d, i) => ({
      sNo: i + 1,
      date: shortDate(d.date),
      session: `${d.sessionLabel} (${formatTime(d.startTime)} – ${formatTime(d.endTime)})`,
      days: formatDays(d.dayValue),
    })),
    totalDays: formatDays(totalDays(days)),
    closing: ["Thanking you,", "", "Yours faithfully,", name, roll],
    verifiedBy: input.verifiedByName
      ? `Verified by: ${input.verifiedByName}, ISHRAE GVPCE Student Chapter`
      : "Verified by: [Coordinator's name — added after verification], ISHRAE GVPCE Student Chapter",
    referenceNo: input.referenceNo ?? "[Reference no. — given after you submit]",
  };
}
