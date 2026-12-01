/**
 * TYPES — the "shape" of our data.
 *
 * These describe what an event, a team, etc. look like. TypeScript uses them
 * to warn us (while we type) if we use a field that doesn't exist.
 * They match the database tables in supabase/migrations/0001_init.sql
 * (database uses snake_case names; here we use camelCase).
 */

/** Event status. Set by an admin. "closed" = finished AND no more submissions. */
export type EventStatus = "upcoming" | "ongoing" | "completed" | "closed";

/** A volunteer team inside one event, e.g. "Social Media / Digital Media Team". */
export interface Team {
  id: string;
  name: string;
  /** Who signs this team's letter (the "FROM"), e.g. "P. S. Kedar" */
  coordinatorName: string;
  /** e.g. "Joint Digital Media Coordinator" */
  coordinatorTitle: string;
  /** Coordinator's signature image (private "signatures" bucket), or null. */
  coordinatorSignaturePath: string | null;
  /** Number of APPROVED volunteers in this team (only a count — never names/roll nos). */
  volunteerCount: number;
}

/** A session a volunteer can pick, e.g. Morning 9:00 AM – 12:00 PM. */
export interface SessionPreset {
  id: string;
  label: string; // "Morning"
  /** Custom = the volunteer types their own start/end time. */
  isCustom: boolean;
  /** 24-hour "HH:MM". null for Custom. */
  startTime: string | null;
  endTime: string | null;
  /** How many days this counts as on the letter (0.5 or 1). null for Custom (auto-calculated). */
  dayValue: number | null;
}

/** One club event (workshop, talk, visit…). */
export interface ClubEvent {
  id: string;
  /** Short web-address name, e.g. "iot-in-modern-ac-2026" → /events/iot-in-modern-ac-2026 */
  slug: string;
  name: string;
  shortDescription: string;
  /** Longer description. Blank lines separate paragraphs. */
  description: string;
  venue: string;
  /** Poster / banner image URL, or null to show the default cool-blue design. */
  bannerUrl: string | null;

  /** Event dates, "YYYY-MM-DD". Same value for a one-day event. */
  startDate: string;
  endDate: string;

  /**
   * Volunteer work period, "YYYY-MM-DD". Volunteers also work on preparation
   * days before the event, so attendance dates are checked against THIS range,
   * not the event dates.
   */
  workPeriodStart: string;
  workPeriodEnd: string;

  status: EventStatus;

  /** When volunteers may submit attendance. ISO date-time. */
  submissionOpensAt: string;
  submissionClosesAt: string;

  teams: Team[];
  sessions: SessionPreset[];

  /** Show the public "Volunteer wall" (names + teams only) for this event? */
  showVolunteerWall: boolean;
}

/* ---------------------------- Staff ---------------------------- */

export type StaffRole = "admin" | "coordinator" | "faculty";

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin (President / Secretary)",
  coordinator: "Student Coordinator",
  faculty: "Faculty Advisor (read-only)",
};

/** A staff login (row in the "profiles" table). */
export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  /** null = account exists but has no access yet */
  role: StaffRole | null;
  /** Shown on letters, e.g. "Joint Digital Media Coordinator" */
  title: string;
  isActive: boolean;
}

/* ------------------- Branches, sections, settings ------------------- */

export interface Branch {
  id: string;
  code: string; // "MECH"
  name: string; // "Mechanical Engineering"
  hodName: string;
  sortOrder: number;
  isActive: boolean;
}

/** Branch + Year + Section → Faculty Advisor */
export interface ClassSection {
  id: string;
  branchId: string;
  year: number; // 1–4
  section: string; // "1"
  facultyAdvisorName: string;
}

export interface AppSettings {
  chapterFacultyAdvisorName: string;
  chapterFacultyAdvisorTitle: string;
  teamLetterCcBranchId: string | null;
  rollNoPattern: string;
  rollNoHint: string;
  presidentName: string;
  presidentTitle: string;
  /** Signature images in the private "signatures" bucket (or null). */
  presidentSignaturePath: string | null;
  facultySignaturePath: string | null;
}
