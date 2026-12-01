import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import { toStaff } from "./db-mappers";
import type { StaffProfile, StaffRole } from "./types";

/**
 * LOGIN CHECKS for staff pages.
 *
 *   getCurrentStaff()  → the logged-in staff member, or null
 *   requireStaff()     → use at the top of a staff page: sends visitors to /login
 *   requireAdmin()     → same, but only admins may continue
 *
 * `cache` means: if several parts of one page ask, we only check once.
 */
export const getCurrentStaff = cache(async (): Promise<StaffProfile | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();

  // getUser() asks Supabase to confirm the login is genuine.
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: row } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle();
  return row ? toStaff(row) : null;
});

/** A logged-in, active staff member with a role. */
export type ActiveStaff = StaffProfile & { role: StaffRole };

export async function requireStaff(): Promise<ActiveStaff> {
  await connection(); // always check on every visit — never build a staff page ahead of time
  if (!isSupabaseConfigured) redirect("/login");
  const staff = await getCurrentStaff();
  if (!staff) redirect("/login");
  // Logged in, but no role yet or switched off by an admin.
  if (!staff.role || !staff.isActive) redirect("/login?error=no-access");
  return staff as ActiveStaff;
}

export async function requireAdmin(): Promise<ActiveStaff> {
  const staff = await requireStaff();
  if (staff.role !== "admin") redirect("/admin?error=admins-only");
  return staff;
}

/**
 * May this staff member work with this event's submissions and letters?
 * Admins and faculty: every event. Coordinators: only events they're assigned to.
 */
export async function staffCanSeeEvent(staff: ActiveStaff, eventId: string): Promise<boolean> {
  if (staff.role === "admin" || staff.role === "faculty") return true;
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_coordinators")
    .select("event_id")
    .eq("event_id", eventId)
    .eq("profile_id", staff.id)
    .maybeSingle();
  return Boolean(data);
}
