import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import { EventForm } from "../EventForm";
import { getActiveCoordinators } from "../coordinators";

export const metadata: Metadata = { title: "Edit event" };

/** ADMIN: edit one event (its teams, sessions and coordinators too). */
export default async function EditEventPage(props: PageProps<"/admin/events/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  const { created, saved } = await props.searchParams;

  // Not a valid id → 404 instead of a database error.
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const event = await getEventById(id);
  if (!event) notFound();

  const supabase = await createClient();
  const [coordinators, { data: assigned }] = await Promise.all([
    getActiveCoordinators(),
    supabase.from("event_coordinators").select("profile_id").eq("event_id", id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin/events" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
          ← All events
        </Link>
        <Link href={`/events/${event.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
          View public page →
        </Link>
      </div>
      <h1 className="text-2xl font-bold text-navy-900">Edit: {event.name}</h1>
      {created && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Event created. It is now visible on the public Events page.
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Saved. The public pages now show these changes.
        </p>
      )}
      <EventForm
        // A new key after each save makes the form start fresh from the saved data.
        key={[...event.teams.map((t) => t.id), ...event.sessions.map((s) => s.id), saved, created].join()}
        event={event}
        coordinators={coordinators}
        assignedCoordinatorIds={(assigned ?? []).map((r) => r.profile_id as string)}
      />
    </div>
  );
}
