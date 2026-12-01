import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "./supabase/admin";
import { isSupabaseConfigured } from "./supabase/config";

/**
 * RATE LIMIT — "has this internet address done this too often recently?"
 *
 *   if (!(await allowRequest("submit", 60, 3600))) return { ok: false, message: "Too many tries…" };
 *
 * We keep only a scrambled (hashed) version of the address. If the check
 * itself fails (e.g. migration 0006 not run yet), we let the request
 * through rather than block real volunteers.
 */
export async function allowRequest(action: string, max: number, windowSeconds: number): Promise<boolean> {
  if (!isSupabaseConfigured) return true;
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
  const hashed = createHash("sha256").update(`${ip}|ishrae-gvpce`).digest("hex").slice(0, 32);

  const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
    p_bucket: `${action}:${hashed}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("Rate limit check failed (is migration 0006 applied?):", error.message);
    return true;
  }
  return data === true;
}

export const TOO_MANY = "Too many attempts from your network. Please wait a few minutes and try again.";
