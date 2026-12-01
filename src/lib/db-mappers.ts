import type {
  AppSettings,
  Branch,
  ClassSection,
  ClubEvent,
  EventStatus,
  SessionPreset,
  StaffProfile,
  StaffRole,
  Team,
} from "./types";

/**
 * MAPPERS — convert database rows (snake_case) into our app types (camelCase).
 * Keeping this in one place means a renamed column only needs fixing here.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- database rows arrive untyped */

/** Database time "09:00:00" → "09:00" */
const hhmm = (t: string | null): string | null => (t ? t.slice(0, 5) : null);

export function toTeam(row: any, volunteerCount = 0): Team {
  return {
    id: row.id,
    name: row.name,
    coordinatorName: row.coordinator_name ?? "",
    coordinatorTitle: row.coordinator_title ?? "",
    coordinatorSignaturePath: row.coordinator_signature_path ?? null,
    volunteerCount,
  };
}

export function toSession(row: any): SessionPreset {
  return {
    id: row.id,
    label: row.label,
    isCustom: row.is_custom,
    startTime: hhmm(row.start_time),
    endTime: hhmm(row.end_time),
    dayValue: row.day_value === null ? null : Number(row.day_value),
  };
}

/**
 * An events row, with its embedded `teams` and `session_presets`.
 * `counts` maps team id → approved volunteer count.
 */
export function toEvent(row: any, counts: Map<string, number> = new Map()): ClubEvent {
  const bySort = (a: any, b: any) => a.sort_order - b.sort_order;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description,
    description: row.description,
    venue: row.venue,
    bannerUrl: row.banner_url,
    startDate: row.start_date,
    endDate: row.end_date,
    workPeriodStart: row.work_period_start,
    workPeriodEnd: row.work_period_end,
    status: row.status as EventStatus,
    submissionOpensAt: row.submission_opens_at,
    submissionClosesAt: row.submission_closes_at,
    showVolunteerWall: row.show_volunteer_wall,
    teams: [...(row.teams ?? [])].sort(bySort).map((t: any) => toTeam(t, counts.get(t.id) ?? 0)),
    sessions: [...(row.session_presets ?? [])].sort(bySort).map(toSession),
  };
}

export function toStaff(row: any): StaffProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: (row.role as StaffRole | null) ?? null,
    title: row.title,
    isActive: row.is_active,
  };
}

export function toBranch(row: any): Branch {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    hodName: row.hod_name,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  };
}

export function toClassSection(row: any): ClassSection {
  return {
    id: row.id,
    branchId: row.branch_id,
    year: row.year,
    section: row.section,
    facultyAdvisorName: row.faculty_advisor_name,
  };
}

export function toSettings(row: any): AppSettings {
  return {
    chapterFacultyAdvisorName: row?.chapter_faculty_advisor_name ?? "",
    chapterFacultyAdvisorTitle: row?.chapter_faculty_advisor_title ?? "Faculty Advisor, ISHRAE Student Chapter",
    teamLetterCcBranchId: row?.team_letter_cc_branch_id ?? null,
    rollNoPattern: row?.roll_no_pattern ?? "^[A-Z0-9]{10,12}$",
    rollNoHint: row?.roll_no_hint ?? "",
    presidentName: row?.president_name ?? "",
    presidentTitle: row?.president_title ?? "President, ISHRAE Student Chapter",
    presidentSignaturePath: row?.president_signature_path ?? null,
    facultySignaturePath: row?.faculty_signature_path ?? null,
  };
}
