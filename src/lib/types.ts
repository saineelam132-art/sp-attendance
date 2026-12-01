/**
 * TYPES — the "shape" of our data.
 *
 * These describe what an event, a team, etc. look like. TypeScript uses them
 * to warn us (while we type) if we use a field that doesn't exist.
 * In Phase 2 the database tables will have the same fields.
 */

/** Event status. Set by an admin. "closed" = finished AND no more submissions. */
export type EventStatus = "upcoming" | "ongoing" | "completed" | "closed";

/** A volunteer team inside one event, e.g. "Social Media / Digital Media Team". */
export interface Team {
  id: string;
  name: string;
  /** Number of APPROVED volunteers in this team (only a count — never names/roll nos). */
  volunteerCount: number;
}

/** A session a volunteer can pick, e.g. Morning 9:00 AM – 12:00 PM. */
export interface SessionPreset {
  id: string;
  label: string; // "Morning"
  /** 24-hour "HH:MM". null for "Custom" (the volunteer types their own times). */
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

  /** When volunteers may submit attendance. ISO date-time with India offset (+05:30). */
  submissionOpensAt: string;
  submissionClosesAt: string;

  teams: Team[];
  sessions: SessionPreset[];

  /** Show the public "Volunteer wall" (names + teams only) for this event? */
  showVolunteerWall: boolean;
}
