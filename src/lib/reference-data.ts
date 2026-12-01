import "server-only";
import { toBranch, toClassSection, toSettings } from "./db-mappers";
import { SAMPLE_BRANCHES, SAMPLE_SECTIONS, SAMPLE_SETTINGS } from "./sample-data";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import type { AppSettings, Branch, ClassSection } from "./types";

/**
 * The lists the volunteer form needs: active branches, their sections
 * (with Faculty Advisor names, for the letter preview) and settings
 * (roll number rule). Public information — no private data here.
 */
export async function getFormReferenceData(): Promise<{
  branches: Branch[];
  sections: ClassSection[];
  settings: AppSettings;
}> {
  if (!isSupabaseConfigured) {
    return { branches: SAMPLE_BRANCHES, sections: SAMPLE_SECTIONS, settings: SAMPLE_SETTINGS };
  }
  const supabase = await createClient();
  const [b, s, st] = await Promise.all([
    supabase.from("branches").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("class_sections").select("*"),
    supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  if (b.error || s.error) throw new Error(`Could not load form lists: ${(b.error ?? s.error)?.message}`);
  return {
    branches: (b.data ?? []).map(toBranch),
    sections: (s.data ?? []).map(toClassSection),
    settings: toSettings(st.data),
  };
}
