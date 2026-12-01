"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  chapterFacultyAdvisorName: z.string().trim().min(2, "Enter the chapter Faculty Advisor's name"),
  chapterFacultyAdvisorTitle: z.string().trim().min(2, "Enter their title"),
  teamLetterCcBranchId: z.string(),
  rollNoPattern: z
    .string()
    .trim()
    .min(1, "Enter a pattern")
    .refine((p) => {
      try {
        new RegExp(p);
        return true;
      } catch {
        return false;
      }
    }, "This pattern has a mistake in it"),
  rollNoHint: z.string().trim(),
});

export async function saveSettings(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }
  const s = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").upsert({
    id: 1,
    chapter_faculty_advisor_name: s.chapterFacultyAdvisorName,
    chapter_faculty_advisor_title: s.chapterFacultyAdvisorTitle,
    team_letter_cc_branch_id: s.teamLetterCcBranchId || null,
    roll_no_pattern: s.rollNoPattern,
    roll_no_hint: s.rollNoHint,
  });
  if (error) return { ok: false, message: error.message };
  await logActivity(staff, "settings.update", "settings", "1", "Updated chapter settings");
  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}
