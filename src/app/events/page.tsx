import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";
import { EventCard } from "@/components/events/EventCard";
import { eventTab, getAllEvents, type EventTab } from "@/lib/events";

export const metadata: Metadata = { title: "Events" };

/** The three tabs. The chosen tab lives in the web address, e.g. /events?tab=completed */
const TABS: { id: EventTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "completed", label: "Completed" },
];

export default async function EventsPage(props: PageProps<"/events">) {
  const { tab } = await props.searchParams;
  const events = await getAllEvents();

  // Count events in each tab (shown next to the tab name).
  const counts = Object.fromEntries(
    TABS.map((t) => [t.id, events.filter((e) => eventTab(e) === t.id).length]),
  ) as Record<EventTab, number>;

  // Which tab to show: the one in the address, otherwise "ongoing" if anything
  // is happening right now, otherwise "upcoming".
  const activeTab: EventTab = TABS.some((t) => t.id === tab)
    ? (tab as EventTab)
    : counts.ongoing > 0
      ? "ongoing"
      : "upcoming";

  let shown = events.filter((e) => eventTab(e) === activeTab);
  // Upcoming/ongoing: soonest first. Completed: most recent first (already sorted that way).
  if (activeTab !== "completed") {
    shown = [...shown].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  return (
    <Container className="py-10">
      <h1 className="text-3xl font-bold text-navy-900">Events</h1>
      <p className="mt-2 text-slate-600">
        Workshops, talks and visits by the ISHRAE Student Chapter. Volunteered at one? Open the event to
        submit your attendance.
      </p>

      {/* Tabs */}
      <nav aria-label="Event filter" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const active = t.id === activeTab;
          return (
            <Link
              key={t.id}
              href={`/events?tab=${t.id}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                active ? "bg-navy-900 text-white" : "bg-navy-50 text-navy-900 hover:bg-navy-100"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-2 text-xs ${active ? "bg-white/20" : "bg-white"}`}>
                {counts[t.id]}
              </span>
            </Link>
          );
        })}
      </nav>

      {shown.length === 0 ? (
        <p className="mt-8 rounded-xl bg-slate-50 p-6 text-center text-slate-600">
          No {activeTab} events right now.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
    </Container>
  );
}
