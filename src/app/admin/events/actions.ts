"use server";

/**
 * SAVE / DELETE EVENT — runs on the server when an admin submits the event form.
 *
 * Steps when saving:
 *   1. Check the person is an admin.
 *   2. Check every field (zod = a library that validates data).
 *   3. Save the event row.
 *   4. Upload the poster image (if a new one was chosen).
 *   5. Save teams, sessions and assigned coordinators.
 *   6. Write to the activity log.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/lib/auth";
import { fromIstInputValue } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/* ------------------------- validation rules ------------------------- */

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const dateTimeText = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a date and time");
const timeText = z.string().regex(/^\d{2}:\d{2}$/, "Pick a time");

const teamSchema = z.object({
  id: z.string().optional(), // missing = new team
  name: z.string().trim().min(1, "Every team needs a name"),
  coordinatorName: z.string().trim(),
  coordinatorTitle: z.string().trim(),
});

const sessionSchema = z
  .object({
    id: z.string().optional(),
    label: z.string().trim().min(1, "Every session needs a name"),
    isCustom: z.boolean(),
    startTime: timeText.nullable(),
    endTime: timeText.nullable(),
    dayValue: z.union([z.literal(0.5), z.literal(1)]).nullable(),
  })
  .refine((s) => s.isCustom || (s.startTime && s.endTime && s.endTime > s.startTime && s.dayValue !== null), {
    message: "Each fixed session needs a start time, a later end time, and a day value",
  });

const eventSchema = z
  .object({
    name: z.string().trim().min(3, "Enter the event name"),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and dashes only, e.g. iot-workshop-2026"),
    shortDescription: z.string().trim().max(200, "Keep it under 200 characters"),
    description: z.string().trim(),
    venue: z.string().trim().min(1, "Enter the venue"),
    startDate: dateText,
    endDate: dateText,
    workPeriodStart: dateText,
    workPeriodEnd: dateText,
    status: z.enum(["upcoming", "ongoing", "completed", "closed"]),
    submissionOpensAt: dateTimeText,
    submissionClosesAt: dateTimeText,
    showVolunteerWall: z.boolean(),
    teams: z.array(teamSchema).min(1, "Add at least one team"),
    sessions: z.array(sessionSchema).min(1, "Add at least one session"),
    coordinatorIds: z.array(z.string()),
  })
  // Extra checks that compare two fields. `path` = which field shows the error.
  .refine((e) => e.endDate >= e.startDate, { path: ["endDate"], message: "End date can't be before the start date" })
  .refine((e) => e.workPeriodEnd >= e.workPeriodStart, {
    path: ["workPeriodEnd"],
    message: "Work period end can't be before its start",
  })
  .refine((e) => e.workPeriodStart <= e.startDate && e.workPeriodEnd >= e.endDate, {
    path: ["workPeriodStart"],
    message: "The work period must include the event dates",
  })
  .refine((e) => e.submissionClosesAt > e.submissionOpensAt, {
    path: ["submissionClosesAt"],
    message: "Submissions must close after they open",
  })
  .refine((e) => new Set(e.teams.map((t) => t.name.toLowerCase())).size === e.teams.length, {
    path: ["teams"],
    message: "Two teams have the same name",
  })
  .refine((e) => e.sessions.filter((s) => s.isCustom).length <= 1, {
    path: ["sessions"],
    message: "Only one Custom session is allowed",
  });

/** Reads the form fields into a plain object for zod to check. */
function readForm(formData: FormData) {
  const text = (k: string) => String(formData.get(k) ?? "");
  const json = (k: string) => {
    try {
      return JSON.parse(text(k) || "[]");
    } catch {
      return [];
    }
  };
  return {
    name: text("name"),
    slug: text("slug"),
    shortDescription: text("shortDescription"),
    description: text("description"),
    venue: text("venue"),
    startDate: text("startDate"),
    endDate: text("endDate"),
    workPeriodStart: text("workPeriodStart"),
    workPeriodEnd: text("workPeriodEnd"),
    status: text("status"),
    submissionOpensAt: text("submissionOpensAt"),
    submissionClosesAt: text("submissionClosesAt"),
    showVolunteerWall: formData.get("showVolunteerWall") === "on",
    teams: json("teams"),
    sessions: json("sessions"),
    coordinatorIds: formData.getAll("coordinatorIds").map(String),
  };
}

const MAX_BANNER_BYTES = 2 * 1024 * 1024; // 2 MB

/* ------------------------------ SAVE ------------------------------ */

export async function saveEvent(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const supabase = await createClient();
  const eventId = String(formData.get("id") ?? "") || null; // empty = new event

  // 1. Validate
  const parsed = eventSchema.safeParse(readForm(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors };
  }
  const e = parsed.data;

  const banner = formData.get("banner");
  const hasNewBanner = banner instanceof File && banner.size > 0;
  if (hasNewBanner) {
    if (!banner.type.startsWith("image/")) {
      return { ok: false, message: "The poster must be an image.", fieldErrors: { banner: "Choose a JPG, PNG or WebP image" } };
    }
    if (banner.size > MAX_BANNER_BYTES) {
      return { ok: false, message: "The poster is too large.", fieldErrors: { banner: "Maximum size is 2 MB" } };
    }
  }

  // 2. Save the event row
  const row = {
    name: e.name,
    slug: e.slug,
    short_description: e.shortDescription,
    description: e.description,
    venue: e.venue,
    start_date: e.startDate,
    end_date: e.endDate,
    work_period_start: e.workPeriodStart,
    work_period_end: e.workPeriodEnd,
    status: e.status,
    submission_opens_at: fromIstInputValue(e.submissionOpensAt),
    submission_closes_at: fromIstInputValue(e.submissionClosesAt),
    show_volunteer_wall: e.showVolunteerWall,
    ...(formData.get("removeBanner") === "on" ? { banner_url: null } : {}),
  };

  const saved = eventId
    ? await supabase.from("events").update(row).eq("id", eventId).select("id").single()
    : await supabase.from("events").insert(row).select("id").single();

  if (saved.error) {
    if (saved.error.code === "23505") {
      // 23505 = "unique value already exists"
      return { ok: false, message: "That web address is already used.", fieldErrors: { slug: "Already used by another event" } };
    }
    return { ok: false, message: `Could not save the event: ${saved.error.message}` };
  }
  const id = saved.data.id as string;

  // 3. Poster upload (Supabase Storage, public "event-banners" bucket)
  if (hasNewBanner) {
    const ext = (banner.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${id}/${Date.now()}.${ext}`;
    const storage = createAdminClient().storage.from("event-banners");
    const { error: upErr } = await storage.upload(path, banner, { contentType: banner.type, upsert: true });
    if (upErr) return { ok: false, message: `Event saved, but the poster upload failed: ${upErr.message}` };
    const { data: pub } = storage.getPublicUrl(path);
    await supabase.from("events").update({ banner_url: pub.publicUrl }).eq("id", id);
  }

  // 4. Teams: update existing, add new, remove deleted
  const teamProblem = await syncChildren(
    "teams",
    id,
    e.teams.map((t, i) => ({
      id: t.id,
      event_id: id,
      name: t.name,
      coordinator_name: t.coordinatorName,
      coordinator_title: t.coordinatorTitle,
      sort_order: i + 1,
    })),
  );
  if (teamProblem) {
    return {
      ok: false,
      message: teamProblem.includes("foreign key")
        ? "A team you removed already has volunteer submissions, so it can't be deleted. Rename it instead."
        : `Could not save teams: ${teamProblem}`,
    };
  }

  // 5. Sessions
  const sessionProblem = await syncChildren(
    "session_presets",
    id,
    e.sessions.map((s, i) => ({
      id: s.id,
      event_id: id,
      label: s.label,
      is_custom: s.isCustom,
      start_time: s.isCustom ? null : s.startTime,
      end_time: s.isCustom ? null : s.endTime,
      day_value: s.isCustom ? null : s.dayValue,
      sort_order: i + 1,
    })),
  );
  if (sessionProblem) return { ok: false, message: `Could not save sessions: ${sessionProblem}` };

  // 6. Coordinators: replace the list
  await supabase.from("event_coordinators").delete().eq("event_id", id);
  if (e.coordinatorIds.length > 0) {
    const { error } = await supabase
      .from("event_coordinators")
      .insert(e.coordinatorIds.map((profile_id) => ({ event_id: id, profile_id })));
    if (error) return { ok: false, message: `Could not save coordinators: ${error.message}` };
  }

  await logActivity(staff, eventId ? "event.update" : "event.create", "event", id, `${eventId ? "Edited" : "Created"} event “${e.name}”`);

  // Refresh pages that show events.
  revalidatePath("/", "layout");

  // Reload the edit page with fresh data (so new teams/sessions get their database ids).
  redirect(`/admin/events/${id}?${eventId ? "saved" : "created"}=1`);
}

/**
 * Makes the database list of teams (or sessions) for one event match `rows`:
 * rows with an id are updated, rows without are added, missing ones deleted.
 * Returns an error message, or null if everything worked.
 */
async function syncChildren(
  table: "teams" | "session_presets",
  eventId: string,
  rows: ({ id?: string } & Record<string, unknown>)[],
): Promise<string | null> {
  const supabase = await createClient();
  const { data: existing } = await supabase.from(table).select("id").eq("event_id", eventId);
  const keepIds = new Set(rows.filter((r) => r.id).map((r) => r.id));
  const toDelete = (existing ?? []).map((r) => r.id as string).filter((x) => !keepIds.has(x));

  if (toDelete.length > 0) {
    const { error } = await supabase.from(table).delete().in("id", toDelete);
    if (error) return error.message;
  }
  for (const { id, ...values } of rows) {
    const { error } = id
      ? await supabase.from(table).update(values).eq("id", id).eq("event_id", eventId)
      : await supabase.from(table).insert(values);
    if (error) return error.message;
  }
  return null;
}

/* ------------------------------ DELETE ------------------------------ */

export async function deleteEvent(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const staff = await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "");

  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) {
    return {
      ok: false,
      message: error.message.includes("foreign key")
        ? "This event already has volunteer submissions, so it can't be deleted. Set its status to Closed instead."
        : `Could not delete: ${error.message}`,
    };
  }
  await logActivity(staff, "event.delete", "event", id, `Deleted event “${name}”`);
  revalidatePath("/", "layout");
  redirect("/admin/events?deleted=1");
}
