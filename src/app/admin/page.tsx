import type { Metadata } from "next";
import Link from "next/link";
import { EventStatusBadge } from "@/components/StatusBadge";
import { requireStaff } from "@/lib/auth";
import { formatDateRange } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { EventStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Staff dashboard" };

type Counts = { pending: number; verified: number; approved: number; rejected: number };

/**
 * STAFF DASHBOARD
 * Admins & faculty see every event; coordinators see only events assigned to them.
 * For each event: how many submissions are pending / verified / approved / rejected.
 */
export default async function AdminDashboard(props: PageProps<"/admin">) {
  const { error } = await props.searchParams;
  const staff = await requireStaff();
  const supabase = await createClient();

  // Which events to show.
  let eventsQuery = supabase
    .from("events")
    .select("id, slug, name, status, start_date, end_date")
    .order("start_date", { ascending: false });
  if (staff.role === "coordinator") {
    const { data: mine } = await supabase.from("event_coordinators").select("event_id").eq("profile_id", staff.id);
    eventsQuery = eventsQuery.in("id", (mine ?? []).map((r) => r.event_id));
  }
  const { data: events } = await eventsQuery;

  // Count submissions per event and status (the database only returns rows this person may see).
  const { data: subs } = await supabase.from("submissions").select("event_id, status");
  const counts = new Map<string, Counts>();
  for (const s of subs ?? []) {
    const c = counts.get(s.event_id) ?? { pending: 0, verified: 0, approved: 0, rejected: 0 };
    if (s.status === "pending") c.pending++;
    else if (s.status === "verified") c.verified++;
    else if (s.status === "approved" || s.status === "letter_issued") c.approved++;
    else if (s.status === "rejected") c.rejected++;
    counts.set(s.event_id, c);
  }

  return (
    <div className="space-y-6">
      {error === "admins-only" && (
        <p role="alert" className="rounded-lg bg-flame-50 p-4 text-sm text-flame-800">
          That page is for admins only.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <p className="text-slate-600">
            {staff.role === "coordinator"
              ? "Events you are a coordinator for."
              : "All events and their volunteer submissions."}
          </p>
        </div>
        {staff.role === "admin" && (
          <Link
            href="/admin/events/new"
            className="inline-flex min-h-11 items-center rounded-full bg-flame-400 px-5 font-semibold text-navy-950 hover:bg-flame-300"
          >
            + New event
          </Link>
        )}
      </div>

      {(events ?? []).length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-6 text-slate-600">
          {staff.role === "coordinator"
            ? "You haven't been assigned to any events yet. Ask an admin to add you to an event."
            : "No events yet."}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {(events ?? []).map((e) => {
            const c = counts.get(e.id) ?? { pending: 0, verified: 0, approved: 0, rejected: 0 };
            return (
              <li key={e.id} className="rounded-2xl border border-navy-100 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-navy-900">{e.name}</h2>
                    <p className="text-sm text-slate-600">{formatDateRange(e.start_date, e.end_date)}</p>
                  </div>
                  <EventStatusBadge status={e.status as EventStatus} />
                </div>
                <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                  <Stat label="Pending" value={c.pending} className="bg-slate-100 text-slate-700" />
                  <Stat label="Verified" value={c.verified} className="bg-ice-100 text-ice-800" />
                  <Stat label="Approved" value={c.approved} className="bg-navy-900 text-white" />
                  <Stat label="Rejected" value={c.rejected} className="bg-flame-100 text-flame-800" />
                </dl>
                <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
                  <Link
                    href={`/admin/review/${e.id}`}
                    className="inline-flex min-h-11 items-center rounded-full bg-flame-400 px-4 text-navy-950 hover:bg-flame-300"
                  >
                    {staff.role === "faculty" ? "View submissions" : `Review submissions${c.pending ? ` (${c.pending} pending)` : ""}`}
                  </Link>
                  {(c.approved > 0 || staff.role === "admin") && (
                    <Link href={`/admin/letters/${e.id}`} className="inline-flex min-h-11 items-center px-2 text-ice-800 hover:underline">
                      Letters
                    </Link>
                  )}
                  {staff.role === "admin" && (
                    <Link href={`/admin/events/${e.id}`} className="inline-flex min-h-11 items-center px-2 text-ice-800 hover:underline">
                      Edit event
                    </Link>
                  )}
                  <Link href={`/events/${e.slug}`} className="inline-flex min-h-11 items-center px-2 text-ice-800 hover:underline">
                    Public page
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className={`flex flex-col-reverse rounded-lg px-1 py-2 ${className}`}>
      <dt className="text-[11px] font-semibold uppercase">{label}</dt>
      <dd className="text-xl font-bold">{value}</dd>
    </div>
  );
}
