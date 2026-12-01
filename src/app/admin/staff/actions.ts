"use server";

/**
 * STAFF ACCOUNTS — add, change role, reset password, remove.
 * Creating logins needs the SECRET key (createAdminClient), so we always
 * check requireAdmin() first.
 *
 * Safety rule: you can't change your OWN role, switch yourself off or
 * remove yourself — so there is always at least one admin left.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const roleSchema = z.enum(["admin", "coordinator", "faculty"]);
const passwordSchema = z.string().min(8, "Password must be at least 8 characters");

const newStaffSchema = z.object({
  fullName: z.string().trim().min(2, "Enter their name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: roleSchema,
  title: z.string().trim(),
  password: passwordSchema,
});

export async function createStaff(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const parsed = newStaffSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }
  const s = parsed.data;

  // 1. Create the login (email already confirmed, so they can sign in straight away).
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: s.email,
    password: s.password,
    email_confirm: true,
    user_metadata: { full_name: s.fullName },
  });
  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return {
      ok: false,
      message: exists ? "An account with this email already exists." : `Could not create the login: ${error.message}`,
      fieldErrors: exists ? { email: "Already has an account" } : undefined,
    };
  }

  // 2. The database made a profile automatically — now give it a role and title.
  const { error: profErr } = await admin
    .from("profiles")
    .upsert({ id: data.user.id, email: s.email, full_name: s.fullName, role: s.role, title: s.title, is_active: true });
  if (profErr) return { ok: false, message: `Login created, but saving the role failed: ${profErr.message}` };

  await logActivity(me, "staff.create", "profile", data.user.id, `Added ${s.fullName} (${s.email}) as ${s.role}`);
  revalidatePath("/admin/staff");
  return { ok: true, message: `${s.fullName} can now sign in with ${s.email} and the password you set. Ask them to change it under “My account”.` };
}

const updateSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().trim().min(2, "Enter their name"),
  role: roleSchema,
  title: z.string().trim(),
  isActive: z.boolean(),
});

export async function updateStaff(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const parsed = updateSchema.safeParse({
    id: formData.get("id"),
    fullName: formData.get("fullName"),
    role: formData.get("role"),
    title: formData.get("title") ?? "",
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const s = parsed.data;

  if (s.id === me.id && (s.role !== "admin" || !s.isActive)) {
    return { ok: false, message: "You can't remove your own admin access. Ask another admin to do it." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: s.fullName, role: s.role, title: s.title, is_active: s.isActive })
    .eq("id", s.id);
  if (error) return { ok: false, message: error.message };

  await logActivity(me, "staff.update", "profile", s.id, `Updated ${s.fullName}: ${s.role}${s.isActive ? "" : " (switched off)"}`);
  revalidatePath("/admin/staff");
  return { ok: true, message: "Saved." };
}

export async function resetStaffPassword(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "");
  const parsed = passwordSchema.safeParse(String(formData.get("password") ?? ""));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password: parsed.data });
  if (error) return { ok: false, message: error.message };

  await logActivity(me, "staff.password_reset", "profile", id, `Reset the password for ${name}`);
  return { ok: true, message: `New password set for ${name}. Share it with them privately.` };
}

export async function removeStaff(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "");
  if (id === me.id) return { ok: false, message: "You can't remove yourself." };

  // Deleting the login also deletes the profile (and their event assignments).
  const { error } = await createAdminClient().auth.admin.deleteUser(id);
  if (error) return { ok: false, message: error.message };

  await logActivity(me, "staff.remove", "profile", id, `Removed staff account ${name}`);
  revalidatePath("/admin/staff");
  return { ok: true, message: `${name} was removed.` };
}
