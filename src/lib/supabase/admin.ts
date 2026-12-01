import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Supabase client with the SECRET key. It ignores all security rules.
 *
 * ⚠️  Only use it in server code, and only AFTER checking that the person is
 *     allowed to do the action (e.g. requireAdmin()). "server-only" above
 *     makes the build fail if this file is ever imported into browser code.
 *
 * Used for: creating staff logins, uploading files, and (Phase 3) saving
 * volunteer submissions.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is missing. Add it to .env.local (see .env.example).");
  }
  return createClient(SUPABASE_URL, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
