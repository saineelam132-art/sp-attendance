import Link from "next/link";
import type { ClubEvent } from "@/lib/types";
import { formatDateRange, dayAndMonth } from "@/lib/format";
import { isSubmissionOpen, showCounts, totalVolunteers } from "@/lib/events";
import { EventStatusBadge } from "@/components/StatusBadge";
import { CalendarIcon, MapPinIcon, UsersIcon } from "@/components/icons";
import { EventArt } from "./EventArt";

/**
 * One event shown as a card (used on Home and Events pages).
 * For completed events it also shows the volunteer count, total and per team.
 * The whole card is clickable and opens the event's page.
 */
export function EventCard({ event }: { event: ClubEvent }) {
  const { day, month } = dayAndMonth(event.startDate);
  const open = isSubmissionOpen(event);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative">
        <EventArt bannerUrl={event.bannerUrl} name={event.name} className="h-32" />
        {/* Date chip */}
        <div className="absolute top-3 left-3 rounded-xl bg-white px-3 py-1.5 text-center shadow">
          <p className="text-xl leading-none font-bold text-navy-900">{day}</p>
          <p className="text-xs font-semibold text-ice-600 uppercase">{month}</p>
        </div>
        <div className="absolute top-3 right-3">
          <EventStatusBadge status={event.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg leading-snug font-bold text-navy-900">
          {/* This link covers the whole card (see the "after:" classes) */}
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {event.name}
          </Link>
        </h3>
        <p className="text-sm text-slate-600">{event.shortDescription}</p>

        <ul className="mt-auto space-y-1.5 text-sm text-navy-800">
          <li className="flex items-center gap-2">
            <CalendarIcon className="size-4 shrink-0 text-ice-600" />
            {formatDateRange(event.startDate, event.endDate)}
          </li>
          <li className="flex items-center gap-2">
            <MapPinIcon className="size-4 shrink-0 text-ice-600" />
            <span className="line-clamp-1">{event.venue}</span>
          </li>
        </ul>

        {showCounts(event) && (
          <div className="rounded-xl bg-ice-50 p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <UsersIcon className="size-4 text-ice-600" />
              {totalVolunteers(event)} volunteers
            </p>
            <ul className="mt-1.5 space-y-0.5 text-xs text-navy-800">
              {event.teams.map((team) => (
                <li key={team.id} className="flex justify-between gap-2">
                  <span>{team.name}</span>
                  <span className="font-semibold">{team.volunteerCount}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {open && (
          <p className="rounded-lg bg-flame-50 px-3 py-2 text-sm font-semibold text-flame-800">
            Volunteer submissions open
          </p>
        )}
      </div>
    </article>
  );
}
