"use server";

import type { ActionResult } from "@/lib/action-result";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Any staff member can change their own password. */
export async function changePassword(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireStaff();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { ok: false, message: "Use at least 8 characters.", fieldErrors: { password: "Too short" } };
  if (password !== confirm) return { ok: false, message: "The two passwords don't match.", fieldErrors: { confirm: "Doesn't match" } };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Password changed. Use the new one next time you sign in." };
}
