import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { EventForm } from "../EventForm";
import { getActiveCoordinators } from "../coordinators";

export const metadata: Metadata = { title: "New event" };

/** ADMIN: create a new event. */
export default async function NewEventPage() {
  await requireAdmin();
  const coordinators = await getActiveCoordinators();
  return (
    <div className="space-y-6">
      <Link href="/admin/events" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← All events
      </Link>
      <h1 className="text-2xl font-bold text-navy-900">New event</h1>
      <EventForm event={null} coordinators={coordinators} />
    </div>
  );
}
