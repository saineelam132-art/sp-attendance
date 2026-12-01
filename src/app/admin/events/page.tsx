import type { Metadata } from "next";
import Link from "next/link";
import { EventStatusBadge } from "@/components/StatusBadge";
import { requireAdmin } from "@/lib/auth";
import { formatDateRange } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { EventStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Manage events" };

/** ADMIN: list of all events, with links to edit them. */
export default async function AdminEventsPage(props: PageProps<"/admin/events">) {
  await requireAdmin();
  const { deleted } = await props.searchParams;
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("id, slug, name, status, start_date, end_date, venue")
    .order("start_date", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">Events</h1>
        <Link
          href="/admin/events/new"
          className="inline-flex min-h-11 items-center rounded-full bg-flame-400 px-5 font-semibold text-navy-950 hover:bg-flame-300"
        >
          + New event
        </Link>
      </div>
      {deleted && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">Event deleted.</p>}

      <ul className="divide-y divide-navy-100 rounded-2xl border border-navy-100 bg-white">
        {(events ?? []).map((e) => (
          <li key={e.id}>
            <Link href={`/admin/events/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-ice-50">
              <span>
                <span className="block font-semibold text-navy-900">{e.name}</span>
                <span className="text-sm text-slate-600">
                  {formatDateRange(e.start_date, e.end_date)} · {e.venue}
                </span>
              </span>
              <EventStatusBadge status={e.status as EventStatus} />
            </Link>
          </li>
        ))}
        {(events ?? []).length === 0 && <li className="p-6 text-slate-600">No events yet. Create the first one!</li>}
      </ul>
    </div>
  );
}
