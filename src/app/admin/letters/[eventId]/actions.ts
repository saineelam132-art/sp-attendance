"use server";

/**
 * ISSUE LETTERS for one event (admins only).
 *   issuePersonal    — one personal letter per approved volunteer
 *   issueTeam        — one team letter
 *   issueSection     — one section-wise letter
 *   issueEverything  — all of the above in one click
 *   uploadTeamSignature — the team coordinator's signature image
 *   emailLetters     — email personal letters (PDF attached) to volunteers
 *   approveLetters   — Faculty Advisor's digital approval
 */
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { escapeHtml, isEmailConfigured, sendEmail } from "@/lib/email";
import { getEventById } from "@/lib/events";
import { siteUrl } from "@/lib/letters/assets";
import { CONTENT_TYPES, renderLetterFile } from "@/lib/letters/files";
import { getEventLetters } from "@/lib/letters/issued";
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

/* ---------------------------------------------------------------------- */
/* EMAIL personal letters to volunteers (PDF attached)                     */
/* ---------------------------------------------------------------------- */

/**
 * target = "unsent"  → every current personal letter not emailed yet
 * target = <letterId> → just that one (sends again even if sent before)
 * Gmail allows ~500 emails a day, so large events may need two days.
 */
export async function emailLetters(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  if (!isEmailConfigured) {
    return { ok: false, message: "Email isn't set up yet. Add SMTP_USER and SMTP_PASS to the settings (see README, “Confirmation emails”)." };
  }
  const eventId = String(formData.get("eventId") ?? "");
  const target = String(formData.get("target") ?? "unsent");
  const event = await getEventById(eventId);
  if (!event) return { ok: false, message: "Event not found." };

  const letters = (await getEventLetters(eventId)).filter(
    (l) => l.kind === "personal" && l.submissionId && (target === "unsent" ? !l.emailedAt : l.id === target),
  );
  if (letters.length === 0) return { ok: false, message: "No letters to email — they have all been sent already." };

  const supabase = await createClient();
  const { data: subs } = await supabase
    .from("submissions")
    .select("id, full_name, email, roll_no, reference_no")
    .in("id", letters.map((l) => l.submissionId!));
  const byId = new Map((subs ?? []).map((s) => [s.id, s]));

  let sent = 0;
  const failed: string[] = [];
  for (const letter of letters) {
    const s = byId.get(letter.submissionId!);
    if (!s) continue;
    const file = await renderLetterFile(letter, "pdf");
    const statusUrl = `${siteUrl()}/check-status?roll=${encodeURIComponent(s.roll_no)}&ref=${encodeURIComponent(s.reference_no)}`;
    const ok = await sendEmail(
      s.email,
      `Your On-Duty letter — ${event.name}`,
      [
        `Dear ${s.full_name},`,
        "",
        `Thank you for volunteering at "${event.name}". Your On-Duty (special attendance) letter is attached as a PDF.`,
        "Please print it and give it to your Faculty Advisor. They can scan the QR code on the letter to check that it is genuine.",
        "",
        `Letter no.: ${letter.referenceNo}`,
        `You can also download it (PDF or Word) from: ${statusUrl}`,
        "",
        "ISHRAE Student Chapter, GVPCE",
      ].join("\n"),
      `<p>Dear ${escapeHtml(s.full_name)},</p>
       <p>Thank you for volunteering at <strong>${escapeHtml(event.name)}</strong>. Your On-Duty (special attendance) letter is attached as a PDF.</p>
       <p>Please print it and give it to your Faculty Advisor. They can scan the QR code on the letter to check that it is genuine.</p>
       <p>Letter no.: <strong>${letter.referenceNo}</strong><br><a href="${statusUrl}">Download it again (PDF or Word)</a></p>
       <p>ISHRAE Student Chapter, GVPCE</p>`,
      [{ filename: file.filename, content: file.data, contentType: CONTENT_TYPES.pdf }],
    );
    if (ok) {
      sent++;
      await supabase.from("letters").update({ emailed_at: new Date().toISOString(), emailed_to: s.email }).eq("id", letter.id);
    } else {
      failed.push(s.full_name);
    }
  }

  await logActivity(staff, "letters.email", "event", eventId, `Emailed ${sent} personal letter(s) for “${event.name}”${failed.length ? `; ${failed.length} failed` : ""}`);
  revalidatePath(`/admin/letters/${eventId}`);
  if (failed.length > 0) {
    return { ok: sent > 0, message: `Sent ${sent}. Could not send to: ${failed.join(", ")}. Check the email settings and try again (only unsent letters are retried).` };
  }
  return { ok: true, message: `Emailed ${sent} letter${sent === 1 ? "" : "s"}.` };
}

/* ---------------------------------------------------------------------- */
/* FACULTY ADVISOR digital approval                                        */
/* ---------------------------------------------------------------------- */

export async function approveLetters(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireStaff();
  if (staff.role !== "faculty") return { ok: false, message: "Only Faculty Advisor accounts can approve letters." };
  const eventId = String(formData.get("eventId") ?? "");
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  if (ids.length === 0) return { ok: false, message: "Nothing to approve." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("approve_letters", { p_letter_ids: ids });
  if (error) return { ok: false, message: error.message };
  revalidatePath(`/admin/letters/${eventId}`);
  return { ok: true, message: data ? `Approved ${data} letter${data === 1 ? "" : "s"}. The approval now appears on the PDF and on the QR check page.` : "Those letters were already approved." };
}

/* ---------------------------------------------------------------------- */
/* One entry point for the Letters page buttons                            */
/* ---------------------------------------------------------------------- */

/** The Letters page sends every button press here with a "task" field. */
export async function letterTask(prev: ActionResult, formData: FormData): Promise<ActionResult> {
  switch (formData.get("task")) {
    case "issue":
      return issueLetters(prev, formData);
    case "email":
      return emailLetters(prev, formData);
    case "approve":
      return approveLetters(prev, formData);
    default:
      return { ok: false, message: "Unknown action." };
  }
}
