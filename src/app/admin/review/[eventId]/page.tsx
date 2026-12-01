import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventStatusBadge } from "@/components/StatusBadge";
import { requireStaff } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { formatDateRange, formatDay } from "@/lib/format";
import { getFormReferenceData } from "@/lib/reference-data";
import { getEventSubmissions } from "@/lib/submissions-db";
import { submissionWarnings } from "@/lib/submissions";
import { createClient } from "@/lib/supabase/server";
import { ReviewTable } from "../ReviewTable";

export const metadata: Metadata = { title: "Review submissions" };

/** STAFF: review all volunteer submissions of one event. */
export default async function ReviewPage(props: PageProps<"/admin/review/[eventId]">) {
  const staff = await requireStaff();
  const { eventId } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound();

  const event = await getEventById(eventId);
  if (!event) notFound();

  // Coordinators may only open events they're assigned to.
  if (staff.role === "coordinator") {
    const supabase = await createClient();
    const { data } = await supabase
      .from("event_coordinators")
      .select("event_id")
      .eq("event_id", eventId)
      .eq("profile_id", staff.id)
      .maybeSingle();
    if (!data) notFound();
  }

  const [submissions, { sections }] = await Promise.all([getEventSubmissions(eventId), getFormReferenceData()]);
  const warnings = Object.fromEntries(submissions.map((s) => [s.id, submissionWarnings(s, event, sections)]));

  return (
    <div className="space-y-6">
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← Dashboard
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-navy-900">{event.name}</h1>
          <EventStatusBadge status={event.status} />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {formatDateRange(event.startDate, event.endDate)} · Work period {formatDay(event.workPeriodStart)} – {formatDay(event.workPeriodEnd)}
        </p>
        <p className="mt-2 text-sm text-slate-600">
          {staff.role === "faculty"
            ? "Read-only view."
            : staff.role === "admin"
              ? "Verify, reject or edit entries, then give final approval."
              : "Check each entry and Verify it, or Reject it with a reason. An admin gives the final approval."}
        </p>
      </div>
      <ReviewTable eventId={eventId} submissions={submissions} warnings={warnings} teams={event.teams} role={staff.role} />
    </div>
  );
}
