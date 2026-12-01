"use server";

/**
 * Save branches (+ HOD names) and class sections (+ Faculty Advisor names).
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const branchSchema = z.object({
  id: z.string().optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9&-]{2,10}$/, "Codes are 2–10 capital letters/numbers, e.g. MECH"),
  name: z.string().trim().min(2, "Enter the branch's full name"),
  hodName: z.string().trim(),
  isActive: z.boolean(),
});

export async function saveBranches(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const parsed = z.array(branchSchema).safeParse(JSON.parse(String(formData.get("branches") ?? "[]")));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const codes = parsed.data.map((b) => b.code);
  if (new Set(codes).size !== codes.length) return { ok: false, message: "Two branches have the same code." };

  const supabase = await createClient();
  for (const [i, b] of parsed.data.entries()) {
    const values = { code: b.code, name: b.name, hod_name: b.hodName, is_active: b.isActive, sort_order: i + 1 };
    const { error } = b.id
      ? await supabase.from("branches").update(values).eq("id", b.id)
      : await supabase.from("branches").insert(values);
    if (error) return { ok: false, message: `Could not save ${b.code}: ${error.message}` };
  }
  await logActivity(staff, "branches.update", "branches", "", "Updated branches / HOD names");
  revalidatePath("/admin/branches");
  // Reload so new rows get their database ids.
  redirect(`/admin/branches?saved=branches`);
}

const sectionSchema = z.object({
  id: z.string().optional(),
  year: z.number().int().min(1).max(4),
  section: z
    .string()
    .trim()
    .toUpperCase()
    // Store "01" as "1" so letters always show one consistent format.
    .transform((s) => (/^\d+$/.test(s) ? String(Number(s)) : s))
    .pipe(z.string().regex(/^[A-Z0-9]{1,3}$/, "Sections are short, e.g. 1, 2 or A")),
  facultyAdvisorName: z.string().trim(),
});

export async function saveSections(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const branchId = String(formData.get("branchId") ?? "");
  const branchCode = String(formData.get("branchCode") ?? "");
  const parsed = z.array(sectionSchema).safeParse(JSON.parse(String(formData.get("sections") ?? "[]")));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const keys = parsed.data.map((s) => `${s.year}-${s.section}`);
  if (new Set(keys).size !== keys.length) return { ok: false, message: "The same Year + Section appears twice." };

  const supabase = await createClient();
  // Remove sections that were deleted on screen.
  const keepIds = parsed.data.filter((s) => s.id).map((s) => s.id as string);
  let del = supabase.from("class_sections").delete().eq("branch_id", branchId);
  if (keepIds.length > 0) del = del.not("id", "in", `(${keepIds.join(",")})`);
  const { error: delErr } = await del;
  if (delErr) return { ok: false, message: delErr.message };

  for (const s of parsed.data) {
    const values = { branch_id: branchId, year: s.year, section: s.section, faculty_advisor_name: s.facultyAdvisorName };
    const { error } = s.id
      ? await supabase.from("class_sections").update(values).eq("id", s.id).eq("branch_id", branchId)
      : await supabase.from("class_sections").insert(values);
    if (error) return { ok: false, message: `Could not save Year ${s.year} Section ${s.section}: ${error.message}` };
  }
  await logActivity(staff, "sections.update", "branch", branchId, `Updated sections / Faculty Advisors for ${branchCode}`);
  revalidatePath("/admin/branches");
  redirect(`/admin/branches?branch=${encodeURIComponent(branchCode)}&saved=sections`);
}
