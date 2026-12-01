"use server";

/**
 * COORDINATOR / ADMIN REVIEW ACTIONS
 *
 *   verify   pending → verified            (coordinators of the event, admins)
 *   reject   pending/verified → rejected   (reason required)
 *   reset    verified/rejected → pending   ("undo")
 *   approve  verified → approved           (admins only — final approval)
 *
 * The database double-checks all of this (migration 0003), so even a
 * clever user can't skip a step.
 */
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireStaff } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

type Op = "verify" | "reject" | "reset" | "approve";

const RULES: Record<Op, { from: string[]; to: string; done: string }> = {
  verify: { from: ["pending"], to: "verified", done: "verified" },
  reject: { from: ["pending", "verified"], to: "rejected", done: "rejected" },
  reset: { from: ["verified", "rejected"], to: "pending", done: "moved back to pending" },
  approve: { from: ["verified"], to: "approved", done: "approved" },
};

export async function reviewSubmissions(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireStaff();
  if (staff.role === "faculty") return { ok: false, message: "Faculty accounts are read-only." };

  const op = String(formData.get("op")) as Op;
  const rule = RULES[op];
  if (!rule) return { ok: false, message: "Unknown action." };
  if (op === "approve" && staff.role !== "admin") return { ok: false, message: "Only admins can give final approval." };

  const eventId = String(formData.get("eventId") ?? "");
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  if (ids.length === 0) return { ok: false, message: "Select at least one submission." };

  const reason = String(formData.get("reason") ?? "").trim();
  if (op === "reject" && reason.length < 5) return { ok: false, message: "Please write a short reason so the volunteer knows what to fix." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submissions")
    .update({ status: rule.to, ...(op === "reject" ? { rejection_reason: reason } : {}) })
    .in("id", ids)
    .eq("event_id", eventId)
    .in("status", rule.from) // only rows where this step makes sense
    .select("id, full_name");
  if (error) return { ok: false, message: friendlyDbError(error.message) };

  const changed = data ?? [];
  if (changed.length === 0) {
    return { ok: false, message: "Nothing changed — the selected entries may already have moved on, or you're not a coordinator for this event." };
  }

  const who = changed.length === 1 ? changed[0].full_name : `${changed.length} submissions`;
  await logActivity(staff, `submission.${op}`, "submission", changed.map((r) => r.id).join(","), `${who} ${rule.done}${op === "reject" ? ` — “${reason}”` : ""}`);
  revalidatePath(`/admin/review/${eventId}`);
  revalidatePath("/admin");

  const skipped = ids.length - changed.length;
  return {
    ok: true,
    message: `${who} ${rule.done}.${skipped > 0 ? ` (${skipped} skipped — they weren't in the right state.)` : ""}`,
  };
}
