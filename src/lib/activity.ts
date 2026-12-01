import "server-only";
import { createClient } from "./supabase/server";
import type { StaffProfile } from "./types";

/**
 * Writes one line to the ACTIVITY LOG ("who did what, and when").
 * Example: logActivity(staff, "event.update", "event", id, "Edited event “IoT Workshop”")
 * A failure to log never stops the main action — it is only reported in the server console.
 */
export async function logActivity(
  staff: StaffProfile,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
) {
  const supabase = await createClient();
  const { error } = await supabase.from("activity_log").insert({
    actor_id: staff.id,
    actor_name: staff.fullName || staff.email,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
  });
  if (error) console.error("Activity log failed:", error.message);
}
