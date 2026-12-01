import "server-only";
import { isSupabaseConfigured } from "../supabase/config";
import { createClient } from "../supabase/server";
import type { AppSettings } from "../types";
import type { Signers } from "./build";
import { DEFAULT_TEMPLATES } from "./templates";
import type { LetterKind, LetterTemplate } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any -- database rows arrive untyped */
function toTemplate(row: any): LetterTemplate {
  return {
    kind: row.kind,
    eventId: row.event_id,
    salutation: row.salutation,
    subject: row.subject,
    body: row.body,
    closing: row.closing,
    showPresident: row.show_president,
    showFacultyAdvisor: row.show_faculty_advisor,
  };
}

/**
 * The template to use for one kind of letter: the event's own wording if an
 * admin customised it, otherwise the default.
 */
export async function getLetterTemplate(kind: LetterKind, eventId: string | null): Promise<LetterTemplate> {
  if (!isSupabaseConfigured) return DEFAULT_TEMPLATES[kind];
  const supabase = await createClient();
  const { data } = await supabase.from("letter_templates").select("*").eq("kind", kind);
  const rows = (data ?? []).map(toTemplate);
  return rows.find((t) => t.eventId === eventId && eventId) ?? rows.find((t) => t.eventId === null) ?? DEFAULT_TEMPLATES[kind];
}

/** All template rows (defaults + event overrides), for the template editor. */
export async function getAllLetterTemplates(): Promise<LetterTemplate[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("letter_templates").select("*");
  return (data ?? []).map(toTemplate);
}

/** President + chapter Faculty Advisor, for the signature blocks. */
export function signersFromSettings(s: AppSettings): Signers {
  return {
    president: { name: s.presidentName, title: s.presidentTitle, signaturePath: s.presidentSignaturePath },
    facultyAdvisor: { name: s.chapterFacultyAdvisorName, title: s.chapterFacultyAdvisorTitle, signaturePath: s.facultySignaturePath },
  };
}
