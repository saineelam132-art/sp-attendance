import { connection } from "next/server";
import { SAMPLE_EVENTS } from "./sample-data";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import { toEvent } from "./db-mappers";
import type { ClubEvent } from "./types";

/**
 * EVENT DATA FUNCTIONS
 *
 * Every page gets event data ONLY through these functions.
 *   - Database connected → read from Supabase.
 *   - No keys in .env.local (demo mode) → use the sample events.
 *
 * `await connection()` tells Next.js "work this out fresh for every visitor"
 * — important because whether a submission window is open depends on the
 * current time.
 */

/** The columns we load for an event, including its teams and sessions. */
const EVENT_SELECT = "*, teams(*), session_presets(*)";

/** team id → number of approved volunteers (from the safe public view). */
async function loadTeamCounts(): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("public_team_counts").select("team_id, volunteer_count");
  if (error) throw new Error(`Could not load volunteer counts: ${error.message}`);
  return new Map((data ?? []).map((r) => [r.team_id as string, r.volunteer_count as number]));
}

/** All events, newest first. */
export async function getAllEvents(): Promise<ClubEvent[]> {
  await connection();
  if (!isSupabaseConfigured) {
    return [...SAMPLE_EVENTS].sort((a, b) => b.startDate.localeCompare(a.startDate));
  }
  const supabase = await createClient();
  const [{ data, error }, counts] = await Promise.all([
    supabase.from("events").select(EVENT_SELECT).order("start_date", { ascending: false }),
    loadTeamCounts(),
  ]);
  if (error) throw new Error(`Could not load events: ${error.message}`);
  return (data ?? []).map((row) => toEvent(row, counts));
}

/** One event by its web-address name (slug), or null if not found. */
export async function getEventBySlug(slug: string): Promise<ClubEvent | null> {
  await connection();
  if (!isSupabaseConfigured) return SAMPLE_EVENTS.find((e) => e.slug === slug) ?? null;

  const supabase = await createClient();
  const [{ data, error }, counts] = await Promise.all([
    supabase.from("events").select(EVENT_SELECT).eq("slug", slug).maybeSingle(),
    loadTeamCounts(),
  ]);
  if (error) throw new Error(`Could not load event: ${error.message}`);
  return data ? toEvent(data, counts) : null;
}

/** One event by its id (used by the admin pages). */
export async function getEventById(id: string): Promise<ClubEvent | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select(EVENT_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load event: ${error.message}`);
  return data ? toEvent(data) : null;
}

/* ------------------------------------------------------------------ */
/* Small helpers that work on an event we already have.               */
/* ------------------------------------------------------------------ */

/** Which tab an event belongs to on the Events page. "closed" shows under Completed. */
export type EventTab = "upcoming" | "ongoing" | "completed";

export function eventTab(event: ClubEvent): EventTab {
  if (event.status === "closed") return "completed";
  return event.status;
}

/** Is the volunteer submission window open right now? */
export function isSubmissionOpen(event: ClubEvent, now: Date = new Date()): boolean {
  if (event.status === "closed") return false;
  const opens = new Date(event.submissionOpensAt);
  const closes = new Date(event.submissionClosesAt);
  return now >= opens && now <= closes;
}

/** Has the submission window not opened yet? */
export function isSubmissionNotYetOpen(event: ClubEvent, now: Date = new Date()): boolean {
  return event.status !== "closed" && now < new Date(event.submissionOpensAt);
}

/** Total approved volunteers across all teams. */
export function totalVolunteers(event: ClubEvent): number {
  return event.teams.reduce((sum, t) => sum + t.volunteerCount, 0);
}

/** Should we show volunteer counts? Only once the event is over. */
export function showCounts(event: ClubEvent): boolean {
  return eventTab(event) === "completed";
}
