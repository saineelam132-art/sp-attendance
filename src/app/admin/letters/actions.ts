"use server";

/** Save or reset letter templates (admins only). */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  kind: z.enum(["personal", "team", "section"]),
  eventId: z.string(),
  salutation: z.string().trim().min(2, "Enter a salutation"),
  subject: z.string().trim().min(5, "Enter a subject"),
  body: z.string().trim().min(20, "Enter the letter's main text"),
  closing: z.string().trim().min(2, "Enter the closing words"),
  showPresident: z.boolean(),
  showFacultyAdvisor: z.boolean(),
});

export async function saveTemplate(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const parsed = schema.safeParse({
    ...Object.fromEntries(formData),
    showPresident: formData.get("showPresident") === "on",
    showFacultyAdvisor: formData.get("showFacultyAdvisor") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }
  const t = parsed.data;
  const eventId = t.eventId || null;
  const values = {
    salutation: t.salutation,
    subject: t.subject,
    body: t.body,
    closing: t.closing,
    show_president: t.showPresident,
    show_faculty_advisor: t.showFacultyAdvisor,
  };

  const supabase = await createClient();
  let query = supabase.from("letter_templates").select("id").eq("kind", t.kind);
  query = eventId ? query.eq("event_id", eventId) : query.is("event_id", null);
  const { data: existing } = await query.maybeSingle();

  const { error } = existing
    ? await supabase.from("letter_templates").update(values).eq("id", existing.id)
    : await supabase.from("letter_templates").insert({ ...values, kind: t.kind, event_id: eventId });
  if (error) return { ok: false, message: error.message };

  await logActivity(staff, "template.update", "letter_template", `${t.kind}:${eventId ?? "default"}`, `Edited the ${t.kind} letter template${eventId ? " for one event" : " (default)"}`);
  revalidatePath("/admin/letters");
  return { ok: true, message: "Template saved. Letters issued from now on use this wording (already-issued letters don't change)." };
}

/** Remove an event's custom wording, so it goes back to the default. */
export async function resetTemplate(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const kind = String(formData.get("kind") ?? "");
  const eventId = String(formData.get("eventId") ?? "");
  if (!eventId) return { ok: false, message: "The default template can't be reset — edit it instead." };

  const supabase = await createClient();
  const { error } = await supabase.from("letter_templates").delete().eq("kind", kind).eq("event_id", eventId);
  if (error) return { ok: false, message: error.message };
  await logActivity(staff, "template.reset", "letter_template", `${kind}:${eventId}`, `Reset the ${kind} letter template for one event to the default`);
  revalidatePath("/admin/letters");
  redirect(`/admin/letters?kind=${kind}&event=${eventId}&reset=1`);
}
