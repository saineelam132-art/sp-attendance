"use server";

/**
 * ISSUE LETTERS for one event (admins only).
 *   issuePersonal    — one personal letter per approved volunteer
 *   issueTeam        — one team letter
 *   issueSection     — one section-wise letter
 *   issueEverything  — all of the above in one click
 *   uploadTeamSignature — the team coordinator's signature image
 */
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { issueLetter, loadEventLetterContext, sectionGroups } from "@/lib/letters/issue";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function issueLetters(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const eventId = String(formData.get("eventId") ?? "");
  const what = String(formData.get("what") ?? ""); // personal | team | section | everything
  const target = String(formData.get("target") ?? ""); // submission id / team id / section key / "new" / "all"

  const ctx = await loadEventLetterContext(eventId);
  if (!ctx) return { ok: false, message: "Event not found." };

  const issued: string[] = [];
  try {
    // ---- personal ----
    if (what === "personal" || what === "everything") {
      const { data: existing } = await (await createClient())
        .from("letters")
        .select("submission_id")
        .eq("event_id", eventId)
        .eq("kind", "personal")
        .eq("is_current", true);
      const hasLetter = new Set((existing ?? []).map((r) => r.submission_id));
      const subs =
        what === "everything" || target === "new"
          ? ctx.ready.filter((s) => !hasLetter.has(s.id))
          : ctx.ready.filter((s) => s.id === target);
      for (const s of subs) issued.push(await issueLetter(ctx, { kind: "personal", submission: s }, staff));
    }
    // ---- team ----
    if (what === "team" || what === "everything") {
      const teams = ctx.event.teams.filter((t) => (what === "everything" || t.id === target) && ctx.ready.some((s) => s.teamId === t.id));
      for (const team of teams) issued.push(await issueLetter(ctx, { kind: "team", team }, staff));
    }
    // ---- section ----
    if (what === "section" || what === "everything") {
      const groups = sectionGroups(ctx).filter((g) => what === "everything" || g.key === target);
      for (const group of groups) issued.push(await issueLetter(ctx, { kind: "section", group }, staff));
    }
  } catch (err) {
    return { ok: false, message: `Stopped after ${issued.length} letter(s): ${err instanceof Error ? err.message : String(err)}` };
  }

  if (issued.length === 0) return { ok: false, message: "Nothing to issue — there are no approved volunteers for that (or they already have letters)." };
  await logActivity(staff, "letters.issue", "event", eventId, `Issued ${issued.length} letter(s) for “${ctx.event.name}” (${what})`);
  revalidatePath(`/admin/letters/${eventId}`);
  return { ok: true, message: `Issued ${issued.length} letter${issued.length === 1 ? "" : "s"}${issued.length === 1 ? ` (${issued[0]})` : ""}.` };
}

const MAX_SIGNATURE = 1024 * 1024;

/** Upload a team coordinator's signature (PNG/JPG, ≤ 1 MB) — or remove it. */
export async function uploadTeamSignature(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const eventId = String(formData.get("eventId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const file = formData.get("signature");
  const supabase = await createClient();

  if (formData.get("remove") === "1") {
    await supabase.from("teams").update({ coordinator_signature_path: null }).eq("id", teamId).eq("event_id", eventId);
    revalidatePath(`/admin/letters/${eventId}`);
    return { ok: true, message: "Signature removed. Re-issue the team letter to update it." };
  }
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose an image first." };
  if (!["image/png", "image/jpeg"].includes(file.type)) return { ok: false, message: "Use a PNG or JPG image." };
  if (file.size > MAX_SIGNATURE) return { ok: false, message: "The image must be 1 MB or smaller." };

  const path = `teams/${teamId}-${Date.now()}.${file.type === "image/png" ? "png" : "jpg"}`;
  const { error } = await createAdminClient().storage.from("signatures").upload(path, file, { contentType: file.type });
  if (error) return { ok: false, message: `Upload failed: ${error.message}` };
  const { error: dbErr } = await supabase.from("teams").update({ coordinator_signature_path: path }).eq("id", teamId).eq("event_id", eventId);
  if (dbErr) return { ok: false, message: dbErr.message };

  await logActivity(staff, "signature.upload", "team", teamId, "Uploaded a team coordinator signature");
  revalidatePath(`/admin/letters/${eventId}`);
  return { ok: true, message: "Signature saved. Issue (or re-issue) the team letter to use it." };
}
