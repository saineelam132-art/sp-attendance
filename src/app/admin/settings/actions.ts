"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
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
  presidentName: z.string().trim(),
  presidentTitle: z.string().trim().min(2, "Enter the President's title"),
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
    president_name: s.presidentName,
    president_title: s.presidentTitle,
  });
  if (error) return { ok: false, message: error.message };
  await logActivity(staff, "settings.update", "settings", "1", "Updated chapter settings");
  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}

/** Upload (or remove) the President's or chapter Faculty Advisor's signature image. */
export async function saveSignature(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const who = String(formData.get("who"));
  const column = who === "president" ? "president_signature_path" : who === "faculty" ? "faculty_signature_path" : null;
  if (!column) return { ok: false, message: "Unknown signature." };
  const supabase = await createClient();

  if (formData.get("remove") === "1") {
    await supabase.from("app_settings").update({ [column]: null }).eq("id", 1);
    revalidatePath("/admin/settings");
    return { ok: true, message: "Signature removed." };
  }

  const file = formData.get("signature");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose an image first." };
  if (!["image/png", "image/jpeg"].includes(file.type)) return { ok: false, message: "Use a PNG or JPG image." };
  if (file.size > 1024 * 1024) return { ok: false, message: "The image must be 1 MB or smaller." };

  const path = `${who}-${Date.now()}.${file.type === "image/png" ? "png" : "jpg"}`;
  const { error } = await createAdminClient().storage.from("signatures").upload(path, file, { contentType: file.type });
  if (error) return { ok: false, message: `Upload failed: ${error.message}` };
  const { error: dbErr } = await supabase.from("app_settings").update({ [column]: path }).eq("id", 1);
  if (dbErr) return { ok: false, message: dbErr.message };

  await logActivity(staff, "signature.upload", "settings", who, `Uploaded the ${who === "president" ? "President's" : "Faculty Advisor's"} signature`);
  revalidatePath("/admin/settings");
  return { ok: true, message: "Signature saved. Letters issued from now on will show it (when switched on in the template)." };
}
