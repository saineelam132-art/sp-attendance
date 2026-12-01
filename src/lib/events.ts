import { connection } from "next/server";
import { SAMPLE_EVENTS } from "./sample-data";
import type { ClubEvent } from "./types";

/**
 * EVENT DATA FUNCTIONS
 *
 * Every page gets event data ONLY through these functions. In Phase 2 we
 * change what's inside them (read from Supabase instead of sample data) and
 * no page has to change.
 *
 * `await connection()` tells Next.js "work this out fresh for every visitor"
 * — important because whether a submission window is open depends on the
 * current time.
 */

/** All events, newest first. */
export async function getAllEvents(): Promise<ClubEvent[]> {
  await connection();
  return [...SAMPLE_EVENTS].sort((a, b) => b.startDate.localeCompare(a.startDate));
}

/** One event by its web-address name (slug), or null if not found. */
export async function getEventBySlug(slug: string): Promise<ClubEvent | null> {
  await connection();
  return SAMPLE_EVENTS.find((e) => e.slug === slug) ?? null;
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
