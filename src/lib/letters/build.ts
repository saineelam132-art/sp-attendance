/**
 * LETTER BUILDERS — real data + a template → a complete LetterDoc.
 *
 *   buildPersonalLetter  FROM volunteer → TO section Faculty Advisor, CC branch HOD
 *   buildTeamLetter      FROM team coordinator → TO chapter Faculty Advisor, CC HOD (Mechanical by default)
 *   buildSectionLetter   FROM President → TO section Faculty Advisor, CC branch HOD
 *
 * Safe to use in the browser (live previews) and on the server (issuing).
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
import { fillPlaceholders, toLines, toParagraphs } from "./templates";
import type { LetterDoc, LetterTemplate, SignatureBlock } from "./types";

export const COLLEGE_LINE = "Gayatri Vidya Parishad College of Engineering (Autonomous)";
export const CHAPTER_LINE = "ISHRAE Student Chapter";

/** "2026-12-01" → "December 1, 2026" (as in the sample letter) */
export function letterDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Shown while a value is still empty, e.g. "[Your name]". */
const or = (value: string | undefined | null, placeholder: string) => (value && value.trim() ? value.trim() : `[${placeholder}]`);

/**
 * Days → the "Dates" text used in team/section tables, like the sample:
 * "29/10/26 (afternoon), 30/10/26, 31/10/26". Full days are just the date.
 */
export function datesSummary(days: AttendanceDay[]): string {
  return sortDays(days)
    .map((d) => {
      if (d.dayValue === 1 && /full/i.test(d.sessionLabel)) return shortDate(d.date);
      if (/custom/i.test(d.sessionLabel)) return `${shortDate(d.date)} (${formatTime(d.startTime)}–${formatTime(d.endTime)})`;
      return `${shortDate(d.date)} (${d.sessionLabel.toLowerCase()})`;
    })
    .join(", ");
}

/** People who may sign at the bottom (when switched on in the template). */
export interface Signers {
  president: { name: string; title: string; signaturePath?: string | null };
  facultyAdvisor: { name: string; title: string; signaturePath?: string | null };
}

function optionalSignatures(t: LetterTemplate, s: Signers): SignatureBlock[] {
  const blocks: SignatureBlock[] = [];
  if (t.showPresident) {
    blocks.push({ label: "Recommended by", name: or(s.president.name, "President's name"), titleLines: [s.president.title], imagePath: s.president.signaturePath });
  }
  if (t.showFacultyAdvisor) {
    blocks.push({ label: "Recommended by", name: or(s.facultyAdvisor.name, "Faculty Advisor's name"), titleLines: [s.facultyAdvisor.title], imagePath: s.facultyAdvisor.signaturePath });
  }
  return blocks;
}

function finish(t: LetterTemplate, values: Record<string, string>) {
  return {
    salutation: fillPlaceholders(t.salutation, values),
    subject: fillPlaceholders(t.subject, values).toUpperCase(),
    paragraphs: toParagraphs(fillPlaceholders(t.body, values)),
    closing: toLines(fillPlaceholders(t.closing, values)),
  };
}

/* ============================== PERSONAL ============================== */

export interface PersonalLetterData {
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
  issueDate: string; // YYYY-MM-DD
  referenceNo?: string;
  verifiedByName?: string | null;
}

export function buildPersonalLetter(d: PersonalLetterData, t: LetterTemplate, signers: Signers): LetterDoc {
  const name = or(d.fullName, "Your name");
  const roll = or(d.rollNo, "Roll number");
  const year = d.year ? yearLabel(d.year) : "[Year]";
  const cls = d.branchCode && d.section ? branchSection(d.branchCode, d.section) : "[Branch & Section]";
  const days = sortDays(d.days);
  const referenceNo = d.referenceNo ?? "[Reference no. — given when the letter is issued]";
  const verifier = d.verifiedByName ?? "";

  const values: Record<string, string> = {
    name: d.fullName,
    roll_no: d.rollNo,
    branch: d.branchCode,
    branch_name: d.branchName,
    year: d.year ? yearLabel(d.year) : "",
    semester: d.semester ? semesterLabel(d.semester) : "",
    section: d.branchCode && d.section ? cls : "",
    team_name: d.teamName,
    event_name: d.eventName,
    dates_and_sessions: datesSummary(days),
    total_days: days.length ? formatDays(totalDays(days)) : "",
    faculty_advisor_name: d.facultyAdvisorName,
    hod_name: d.hodName,
    coordinator_name: verifier,
    issue_date: letterDate(d.issueDate),
    reference_no: referenceNo,
  };

  return {
    kind: "personal",
    referenceNo,
    from: [name, `${roll}, ${year}, ${cls}`, COLLEGE_LINE],
    date: letterDate(d.issueDate),
    to: [or(d.facultyAdvisorName, "Faculty Advisor's name"), `Faculty Advisor, ${year} ${cls}`, COLLEGE_LINE],
    cc: [or(d.hodName, "HOD's name"), `HOD, Department of ${or(d.branchName, "Branch")}`, COLLEGE_LINE],
    ...finish(t, values),
    table: {
      columns: [
        { label: "S. No.", width: 1, align: "center" },
        { label: "Date", width: 2 },
        { label: "Session / Time", width: 5 },
        { label: "No. of Days", width: 1.5, align: "center" },
      ],
      rows: days.map((day, i) => [String(i + 1), shortDate(day.date), `${day.sessionLabel} (${formatTime(day.startTime)} – ${formatTime(day.endTime)})`, formatDays(day.dayValue)]),
      total: { label: "Total", value: formatDays(totalDays(days)) },
    },
    signatures: [{ label: "", name, titleLines: [roll], imagePath: null }, ...optionalSignatures(t, signers)],
    verifiedBy: `Verified by: ${verifier || "[Coordinator's name — added after verification]"}, ISHRAE GVPCE Student Chapter`,
  };
}

/* ============================ TEAM & SECTION ============================ */

/** One row in a team/section table. */
export interface VolunteerRow {
  fullName: string;
  rollNo: string;
  year: number;
  branchCode: string;
  section: string;
  teamName: string;
  days: AttendanceDay[];
}

/** Sort volunteers like the sample: by year, then branch & section, then name. */
function sortVolunteers(rows: VolunteerRow[]): VolunteerRow[] {
  return [...rows].sort(
    (a, b) =>
      a.year - b.year ||
      a.branchCode.localeCompare(b.branchCode) ||
      a.section.localeCompare(b.section, "en", { numeric: true }) ||
      a.fullName.localeCompare(b.fullName),
  );
}

export interface TeamLetterData {
  teamName: string;
  coordinatorName: string;
  coordinatorTitle: string;
  coordinatorSignaturePath?: string | null;
  eventName: string;
  facultyAdvisorName: string; // chapter FA (TO)
  facultyAdvisorTitle: string;
  ccHodName: string;
  ccBranchName: string;
  volunteers: VolunteerRow[];
  issueDate: string;
  referenceNo?: string;
}

export function buildTeamLetter(d: TeamLetterData, t: LetterTemplate, signers: Signers): LetterDoc {
  const referenceNo = d.referenceNo ?? "[Reference no.]";
  const coordinator = or(d.coordinatorName, "Coordinator's name");
  const coordinatorTitle = or(d.coordinatorTitle, "Coordinator's title");
  const vols = sortVolunteers(d.volunteers);

  const values: Record<string, string> = {
    team_name: d.teamName,
    coordinator_name: d.coordinatorName,
    coordinator_title: d.coordinatorTitle,
    event_name: d.eventName,
    volunteer_count: String(vols.length),
    faculty_advisor_name: d.facultyAdvisorName,
    hod_name: d.ccHodName,
    issue_date: letterDate(d.issueDate),
    reference_no: referenceNo,
  };

  return {
    kind: "team",
    referenceNo,
    from: [coordinator, coordinatorTitle, CHAPTER_LINE, COLLEGE_LINE],
    date: letterDate(d.issueDate),
    to: [or(d.facultyAdvisorName, "Chapter Faculty Advisor"), d.facultyAdvisorTitle, COLLEGE_LINE],
    cc: d.ccHodName || d.ccBranchName ? [or(d.ccHodName, "HOD's name"), `HOD, Department of ${or(d.ccBranchName, "Branch")}`, COLLEGE_LINE] : [],
    ...finish(t, values),
    table: {
      columns: [
        { label: "S. No.", width: 1, align: "center" },
        { label: "Name", width: 3 },
        { label: "Year", width: 1.4, align: "center" },
        { label: "Branch and Section", width: 1.8 },
        { label: "Dates", width: 6 },
        { label: "No. of Days", width: 1.3, align: "center" },
      ],
      rows: vols.map((v, i) => [
        String(i + 1),
        v.fullName,
        yearLabel(v.year),
        branchSection(v.branchCode, v.section),
        datesSummary(v.days),
        formatDays(totalDays(v.days)),
      ]),
    },
    signatures: [
      { label: "", name: coordinator, titleLines: [coordinatorTitle, CHAPTER_LINE, COLLEGE_LINE], imagePath: d.coordinatorSignaturePath },
      ...optionalSignatures(t, signers),
    ],
  };
}

export interface SectionLetterData {
  branchCode: string;
  branchName: string;
  year: number;
  section: string;
  facultyAdvisorName: string;
  hodName: string;
  eventName: string;
  volunteers: VolunteerRow[];
  issueDate: string;
  referenceNo?: string;
}

export function buildSectionLetter(d: SectionLetterData, t: LetterTemplate, signers: Signers): LetterDoc {
  const referenceNo = d.referenceNo ?? "[Reference no.]";
  const cls = branchSection(d.branchCode, d.section);
  const year = yearLabel(d.year);
  const president = or(signers.president.name, "President's name");
  const vols = sortVolunteers(d.volunteers);

  const values: Record<string, string> = {
    section: cls,
    year,
    branch: d.branchCode,
    branch_name: d.branchName,
    event_name: d.eventName,
    volunteer_count: String(vols.length),
    faculty_advisor_name: d.facultyAdvisorName,
    hod_name: d.hodName,
    president_name: signers.president.name,
    president_title: signers.president.title,
    issue_date: letterDate(d.issueDate),
    reference_no: referenceNo,
  };

  // The President is already the main signer of section letters.
  const extra = optionalSignatures({ ...t, showPresident: false }, signers);

  return {
    kind: "section",
    referenceNo,
    from: [president, signers.president.title, COLLEGE_LINE],
    date: letterDate(d.issueDate),
    to: [or(d.facultyAdvisorName, "Faculty Advisor's name"), `Faculty Advisor, ${year} ${cls}`, COLLEGE_LINE],
    cc: [or(d.hodName, "HOD's name"), `HOD, Department of ${or(d.branchName, "Branch")}`, COLLEGE_LINE],
    ...finish(t, values),
    table: {
      columns: [
        { label: "S. No.", width: 1, align: "center" },
        { label: "Name", width: 3 },
        { label: "Roll No.", width: 2.4 },
        { label: "Team", width: 2.6 },
        { label: "Dates", width: 5 },
        { label: "No. of Days", width: 1.3, align: "center" },
      ],
      rows: vols.map((v, i) => [String(i + 1), v.fullName, v.rollNo, v.teamName, datesSummary(v.days), formatDays(totalDays(v.days))]),
    },
    signatures: [{ label: "", name: president, titleLines: [signers.president.title, COLLEGE_LINE], imagePath: signers.president.signaturePath }, ...extra],
  };
}

/** Short title for lists, e.g. "Team letter — Social Media / Digital Media Team". */
export function letterTitle(doc: LetterDoc, what: string): string {
  return `${doc.kind === "personal" ? "Personal letter" : doc.kind === "team" ? "Team letter" : "Section letter"} — ${what}`;
}
