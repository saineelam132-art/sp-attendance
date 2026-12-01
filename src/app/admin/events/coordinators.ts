import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toStaff } from "@/lib/db-mappers";

/** All active coordinator accounts, A–Z (for the "assign coordinators" checkboxes). */
export async function getActiveCoordinators() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "coordinator")
    .eq("is_active", true)
    .order("full_name");
  return (data ?? []).map(toStaff);
}
