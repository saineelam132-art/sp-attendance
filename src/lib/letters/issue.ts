import "server-only";
import { formatDays, totalDays, yearLabel } from "../attendance";
import { getEventById } from "../events";
import { todayInIndia } from "../format";
import { getFormReferenceData } from "../reference-data";
import { newReferenceNo } from "../reference-no";
import { getEventSubmissions } from "../submissions-db";
import type { Submission } from "../submissions";
import { createClient } from "../supabase/server";
import type { AppSettings, Branch, ClassSection, ClubEvent, StaffProfile, Team } from "../types";
import { buildPersonalLetter, buildSectionLetter, buildTeamLetter, datesSummary, type VolunteerRow } from "./build";
import { getLetterTemplate, signersFromSettings } from "./data";
import type { LetterDoc, LetterKind, LetterTemplate } from "./types";

/**
 * ISSUING LETTERS
 *
 * Issuing = build the letter from today's data, give it a new reference
 * number, and save a FROZEN copy in the "letters" table. Downloads and the
 * QR verification page always use that frozen copy, so an issued letter
 * never changes. If the details change, an admin re-issues: the new letter
 * replaces the old one (whose QR page then says "replaced").
 */

/** Only these volunteers appear on letters. */
export const LETTER_READY = ["approved", "letter_issued"] as const;

/** Everything needed to build any letter for one event. */
export interface EventLetterContext {
  event: ClubEvent;
  settings: AppSettings;
  branches: Branch[];
  sections: ClassSection[];
  templates: Record<LetterKind, LetterTemplate>;
  /** Approved (or already issued) submissions. */
  ready: Submission[];
}

export async function loadEventLetterContext(eventId: string): Promise<EventLetterContext | null> {
  const event = await getEventById(eventId);
  if (!event) return null;
  const [{ settings, sections }, all, personal, team, section, branchesAll] = await Promise.all([
    getFormReferenceData(),
    getEventSubmissions(eventId),
    getLetterTemplate("personal", eventId),
    getLetterTemplate("team", eventId),
    getLetterTemplate("section", eventId),
    loadAllBranches(),
  ]);
  return {
    event,
    settings,
    branches: branchesAll,
    sections,
    templates: { personal, team, section },
    ready: all.filter((s) => (LETTER_READY as readonly string[]).includes(s.status)),
  };
}

/** All branches, including inactive ones (old letters may use them). */
async function loadAllBranches(): Promise<Branch[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("branches").select("*").order("sort_order");
  return (data ?? []).map((b) => ({
    id: b.id,
    code: b.code,
    name: b.name,
    hodName: b.hod_name,
    sortOrder: b.sort_order,
    isActive: b.is_active,
  }));
}

const toRow = (s: Submission): VolunteerRow => ({
  fullName: s.fullName,
  rollNo: s.rollNo,
  year: s.year,
  branchCode: s.branchCode,
  section: s.section,
  teamName: s.teamName,
  days: s.days,
});

/* --------------------------- building --------------------------- */

export function personalDoc(ctx: EventLetterContext, s: Submission, referenceNo?: string): LetterDoc {
  const cls = ctx.sections.find((c) => c.branchId === s.branchId && c.year === s.year && c.section === s.section);
  return buildPersonalLetter(
    {
      fullName: s.fullName,
      rollNo: s.rollNo,
      branchCode: s.branchCode,
      branchName: s.branchName,
      year: s.year,
      semester: s.semester,
      section: s.section,
      teamName: s.teamName,
      eventName: ctx.event.name,
      facultyAdvisorName: cls?.facultyAdvisorName ?? "",
      hodName: s.hodName,
      days: s.days,
      issueDate: todayInIndia(),
      referenceNo,
      verifiedByName: s.verifiedByName,
    },
    ctx.templates.personal,
    signersFromSettings(ctx.settings),
  );
}

export function teamDoc(ctx: EventLetterContext, team: Team, referenceNo?: string): LetterDoc {
  const cc = ctx.branches.find((b) => b.id === ctx.settings.teamLetterCcBranchId);
  return buildTeamLetter(
    {
      teamName: team.name,
      coordinatorName: team.coordinatorName,
      coordinatorTitle: team.coordinatorTitle,
      coordinatorSignaturePath: team.coordinatorSignaturePath,
      eventName: ctx.event.name,
      facultyAdvisorName: ctx.settings.chapterFacultyAdvisorName,
      facultyAdvisorTitle: ctx.settings.chapterFacultyAdvisorTitle,
      ccHodName: cc?.hodName ?? "",
      ccBranchName: cc?.name ?? "",
      volunteers: ctx.ready.filter((s) => s.teamId === team.id).map(toRow),
      issueDate: todayInIndia(),
      referenceNo,
    },
    ctx.templates.team,
    signersFromSettings(ctx.settings),
  );
}

/** One Year + Branch + Section group of approved volunteers. */
export interface SectionGroup {
  key: string; // "branchId|year|section"
  branchId: string;
  branchCode: string;
  year: number;
  section: string;
  label: string; // "2nd Year, MECH 1"
  volunteers: Submission[];
}

export function sectionGroups(ctx: EventLetterContext): SectionGroup[] {
  const groups = new Map<string, SectionGroup>();
  for (const s of ctx.ready) {
    const key = `${s.branchId}|${s.year}|${s.section}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        branchId: s.branchId,
        branchCode: s.branchCode,
        year: s.year,
        section: s.section,
        label: `${yearLabel(s.year)}, ${s.branchCode} ${s.section}`,
        volunteers: [],
      });
    }
    groups.get(key)!.volunteers.push(s);
  }
  return [...groups.values()].sort(
    (a, b) => a.year - b.year || a.branchCode.localeCompare(b.branchCode) || a.section.localeCompare(b.section, "en", { numeric: true }),
  );
}

export function sectionDoc(ctx: EventLetterContext, g: SectionGroup, referenceNo?: string): LetterDoc {
  const branch = ctx.branches.find((b) => b.id === g.branchId);
  const cls = ctx.sections.find((c) => c.branchId === g.branchId && c.year === g.year && c.section === g.section);
  return buildSectionLetter(
    {
      branchCode: g.branchCode,
      branchName: branch?.name ?? "",
      year: g.year,
      section: g.section,
      facultyAdvisorName: cls?.facultyAdvisorName ?? "",
      hodName: branch?.hodName ?? "",
      eventName: ctx.event.name,
      volunteers: g.volunteers.map(toRow),
      issueDate: todayInIndia(),
      referenceNo,
    },
    ctx.templates.section,
    signersFromSettings(ctx.settings),
  );
}

/* --------------------------- saving --------------------------- */

type Target =
  | { kind: "personal"; submission: Submission }
  | { kind: "team"; team: Team }
  | { kind: "section"; group: SectionGroup };

/**
 * Builds + saves one letter. Any earlier letter for the same person / team /
 * section is marked as replaced. Returns the new reference number.
 */
export async function issueLetter(ctx: EventLetterContext, target: Target, staff: StaffProfile): Promise<string> {
  const supabase = await createClient();
  const referenceNo = newReferenceNo("LTR");

  let doc: LetterDoc;
  let title: string;
  let summary: Record<string, unknown>;
  let link: Record<string, unknown>;
  let previous = supabase.from("letters").select("id").eq("event_id", ctx.event.id).eq("kind", target.kind).eq("is_current", true);

  if (target.kind === "personal") {
    const s = target.submission;
    doc = personalDoc(ctx, s, referenceNo);
    title = `Personal letter — ${s.fullName}`;
    summary = { issuedTo: s.fullName, team: s.teamName, class: `${yearLabel(s.year)}, ${s.branchCode} ${s.section}`, dates: datesSummary(s.days), totalDays: formatDays(totalDays(s.days)) };
    link = { submission_id: s.id };
    previous = previous.eq("submission_id", s.id);
  } else if (target.kind === "team") {
    doc = teamDoc(ctx, target.team, referenceNo);
    title = `Team letter — ${target.team.name}`;
    summary = { team: target.team.name, volunteers: volunteersSummary(ctx.ready.filter((s) => s.teamId === target.team.id)) };
    link = { team_id: target.team.id };
    previous = previous.eq("team_id", target.team.id);
  } else {
    const g = target.group;
    doc = sectionDoc(ctx, g, referenceNo);
    title = `Section letter — ${g.label}`;
    summary = { class: g.label, volunteers: volunteersSummary(g.volunteers) };
    link = { branch_id: g.branchId, year: g.year, section: g.section };
    previous = previous.eq("branch_id", g.branchId).eq("year", g.year).eq("section", g.section);
  }

  const { data: old } = await previous;
  const { data: created, error } = await supabase
    .from("letters")
    .insert({
      reference_no: referenceNo,
      kind: target.kind,
      event_id: ctx.event.id,
      ...link,
      title,
      content: doc,
      public_summary: { eventName: ctx.event.name, ...summary },
      issued_by: staff.id,
      issued_by_name: staff.fullName || staff.email,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  if (old && old.length > 0) {
    await supabase.from("letters").update({ is_current: false, replaced_by: created.id }).in("id", old.map((r) => r.id));
  }
  if (target.kind === "personal" && target.submission.status === "approved") {
    await supabase.from("submissions").update({ status: "letter_issued" }).eq("id", target.submission.id);
  }
  return referenceNo;
}

/** Names + dates only (never roll numbers or contacts) for the public verify page. */
function volunteersSummary(subs: Submission[]) {
  return subs
    .map((s) => ({ name: s.fullName, dates: datesSummary(s.days), days: formatDays(totalDays(s.days)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
