import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/Container";
import { EventArt } from "@/components/events/EventArt";
import { EventStatusBadge } from "@/components/StatusBadge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ArrowRightIcon, CalendarIcon, ClockIcon, MapPinIcon, UsersIcon } from "@/components/icons";
import {
  getEventBySlug,
  isSubmissionNotYetOpen,
  isSubmissionOpen,
  showCounts,
  totalVolunteers,
} from "@/lib/events";
import { formatDateRange, formatDateTime, formatTime } from "@/lib/format";

/** Sets the browser tab title to the event's name. */
export async function generateMetadata(props: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const event = await getEventBySlug(slug);
  return { title: event?.name ?? "Event not found" };
}

/**
 * EVENT DETAIL PAGE — /events/<slug>
 * Shows the description, dates, venue, teams, volunteer count, sessions,
 * and the "Submit volunteer attendance" button while the window is open.
 */
export default async function EventDetailPage(props: PageProps<"/events/[slug]">) {
  const { slug } = await props.params;
  const event = await getEventBySlug(slug);
  if (!event) notFound(); // shows the 404 page

  const open = isSubmissionOpen(event);
  const notYetOpen = isSubmissionNotYetOpen(event);
  const counts = showCounts(event);

  return (
    <>
      <EventArt bannerUrl={event.bannerUrl} name={event.name} className="h-40 sm:h-56" />

      <Container className="py-8">
        <Link href="/events" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-600 hover:underline">
          ← All events
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <EventStatusBadge status={event.status} />
        </div>
        <h1 className="mt-3 text-3xl font-bold text-navy-900 sm:text-4xl">{event.name}</h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* ---------- Left: details ---------- */}
          <div className="space-y-8 lg:col-span-2">
            <ul className="grid gap-3 sm:grid-cols-2">
              <InfoItem icon={CalendarIcon} label="Event dates" value={formatDateRange(event.startDate, event.endDate)} />
              <InfoItem icon={MapPinIcon} label="Venue" value={event.venue} />
              <InfoItem
                icon={ClockIcon}
                label="Volunteer work period"
                value={formatDateRange(event.workPeriodStart, event.workPeriodEnd)}
              />
              {counts && <InfoItem icon={UsersIcon} label="Volunteers" value={`${totalVolunteers(event)} students`} />}
            </ul>

            <section>
              <h2 className="text-xl font-bold text-navy-900">About this event</h2>
              {event.description.split("\n\n").map((para) => (
                <p key={para} className="mt-3 text-slate-700">
                  {para}
                </p>
              ))}
            </section>

            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-navy-900">Volunteer teams</h2>
                {event.showVolunteerWall && counts && (
                  <Link href={`/events/${event.slug}/volunteers`} className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
                    See the volunteer wall →
                  </Link>
                )}
              </div>
              <ul className="mt-3 divide-y divide-navy-100 rounded-2xl border border-navy-100">
                {event.teams.map((team) => (
                  <li key={team.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="font-medium text-navy-900">{team.name}</span>
                    {counts && (
                      <span className="rounded-full bg-ice-100 px-3 py-0.5 text-sm font-semibold text-ice-800">
                        {team.volunteerCount}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-bold text-navy-900">Sessions</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {event.sessions.map((s) => (
                  <li key={s.id} className="rounded-full bg-navy-50 px-3 py-1.5 text-sm text-navy-900">
                    <span className="font-semibold">{s.label}</span>
                    {s.startTime && s.endTime
                      ? ` · ${formatTime(s.startTime)} – ${formatTime(s.endTime)}`
                      : " · your own times"}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* ---------- Right: submission box ---------- */}
          <aside className="lg:col-span-1">
            <div className="rounded-2xl border border-navy-100 bg-ice-50 p-5 lg:sticky lg:top-24">
              <h2 className="text-lg font-bold text-navy-900">Volunteer attendance</h2>

              {open && (
                <>
                  <p className="mt-2 text-sm text-slate-700">
                    Submissions are open until <strong>{formatDateTime(event.submissionClosesAt)}</strong>.
                    It takes about 2 minutes.
                  </p>
                  <ButtonLink href={`/events/${event.slug}/submit`} className="mt-4 w-full">
                    Submit volunteer attendance
                    <ArrowRightIcon className="size-5" />
                  </ButtonLink>
                </>
              )}

              {notYetOpen && (
                <p className="mt-2 text-sm text-slate-700">
                  Submissions open on <strong>{formatDateTime(event.submissionOpensAt)}</strong> and close on{" "}
                  <strong>{formatDateTime(event.submissionClosesAt)}</strong>.
                </p>
              )}

              {!open && !notYetOpen && (
                <p className="mt-2 text-sm text-slate-700">
                  Submissions for this event are closed. If you volunteered and missed the deadline, please
                  contact the event coordinator.
                </p>
              )}

              <ButtonLink href="/check-status" variant="secondary" className="mt-3 w-full">
                Check my status
              </ButtonLink>
            </div>
          </aside>
        </div>
      </Container>
    </>
  );
}

/** One small "icon + label + value" item. */
function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: (p: { className?: string }) => React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <li className="flex gap-3 rounded-xl border border-navy-100 p-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-ice-600" />
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase">{label}</p>
        <p className="font-medium text-navy-900">{value}</p>
      </div>
    </li>
  );
}
