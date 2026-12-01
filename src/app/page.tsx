import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/Container";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EventCard } from "@/components/events/EventCard";
import { ArrowRightIcon, FileCheckIcon, PencilIcon, ShieldCheckIcon, SnowflakeIcon } from "@/components/icons";
import { eventTab, getAllEvents, isSubmissionOpen } from "@/lib/events";
import { SITE } from "@/lib/site";

/**
 * HOME PAGE
 * Sections: hero → "submit now" strip → how it works → upcoming → recent → about.
 */
export default async function HomePage() {
  const events = await getAllEvents();

  const openForSubmission = events.filter((e) => isSubmissionOpen(e));
  // Upcoming + ongoing, soonest first.
  const upcoming = events
    .filter((e) => eventTab(e) !== "completed")
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 3);
  // Most recent completed events (getAllEvents is already newest-first).
  const recent = events.filter((e) => eventTab(e) === "completed").slice(0, 3);

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="relative overflow-hidden bg-linear-to-br from-navy-950 via-navy-900 to-navy-700 text-white">
        <SnowflakeIcon className="pointer-events-none absolute -top-10 -right-10 size-72 text-ice-400/10" />
        <SnowflakeIcon className="pointer-events-none absolute bottom-6 left-1/2 size-16 text-ice-400/10" />
        <Container className="relative py-14 sm:py-20">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-ice-200">
            <SnowflakeIcon className="size-4" />
            {SITE.chapterName} · GVPCE
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl leading-tight font-extrabold sm:text-5xl">
            Thank you for volunteering. <span className="text-ice-400">Your On‑Duty letter is a few taps away.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-navy-100">
            Submit your volunteer attendance once. A coordinator verifies it, and you get a correctly
            formatted, QR-verified letter for your Faculty Advisor and HOD. No more rewriting.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={openForSubmission[0] ? `/events/${openForSubmission[0].slug}` : "/events"}>
              Submit volunteer attendance
              <ArrowRightIcon className="size-5" />
            </ButtonLink>
            <ButtonLink href="/check-status" variant="onDark">
              Check my status
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* ---------- OPEN FOR SUBMISSIONS ---------- */}
      {openForSubmission.length > 0 && (
        <Container className="-mt-6 relative">
          <div className="rounded-2xl border border-flame-300 bg-flame-50 p-5 shadow-sm">
            <h2 className="text-base font-bold text-navy-900">Open for volunteer submissions now</h2>
            <ul className="mt-3 space-y-2">
              {openForSubmission.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/events/${e.slug}`}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-white px-4 py-2 font-semibold text-navy-900 hover:bg-flame-100"
                  >
                    {e.name}
                    <ArrowRightIcon className="size-5 shrink-0 text-flame-700" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      )}

      {/* ---------- HOW IT WORKS ---------- */}
      <Container className="mt-14">
        <h2 className="text-2xl font-bold text-navy-900">How it works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: PencilIcon,
              title: "1. Submit once",
              text: "Fill one short form on your phone: your details, team and the days you worked. See your letter preview as you type.",
            },
            {
              icon: ShieldCheckIcon,
              title: "2. Coordinator verifies",
              text: "Your event coordinator checks the details and approves them. Track your status any time with your reference number.",
            },
            {
              icon: FileCheckIcon,
              title: "3. Download your letter",
              text: "Get a clean On-Duty letter with a QR code your Faculty Advisor and HOD can scan to confirm it is genuine.",
            },
          ].map((step) => (
            <li key={step.title} className="rounded-2xl border border-navy-100 bg-white p-5">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-ice-100 text-ice-800">
                <step.icon className="size-6" />
              </span>
              <h3 className="mt-3 font-bold text-navy-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </Container>

      {/* ---------- UPCOMING EVENTS ---------- */}
      <EventSection title="Upcoming & ongoing events" href="/events?tab=upcoming" events={upcoming} empty="No upcoming events right now. Check back soon!" />

      {/* ---------- RECENT EVENTS ---------- */}
      <EventSection title="Recent events" href="/events?tab=completed" events={recent} empty="No completed events yet." />

      {/* ---------- ABOUT ---------- */}
      <Container className="mt-16">
        <div className="overflow-hidden rounded-2xl border border-navy-100">
          {/* College letterhead banner — hidden on phones, where it would be too small to read */}
          <div className="hidden bg-white p-3 sm:block">
            <Image
              src={SITE.bannerPath}
              alt={`${SITE.collegeName} letterhead`}
              width={2000}
              height={139}
              className="h-auto w-full"
            />
          </div>
          <div className="bg-ice-50 p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-navy-900">About the {SITE.chapterName}</h2>
            {SITE.about.map((para) => (
              <p key={para} className="mt-3 max-w-3xl text-slate-700">
                {para}
              </p>
            ))}
          </div>
        </div>
      </Container>
    </>
  );
}

/** A heading + "View all" link + a grid of event cards. */
function EventSection({
  title,
  href,
  events,
  empty,
}: {
  title: string;
  href: string;
  events: Awaited<ReturnType<typeof getAllEvents>>;
  empty: string;
}) {
  return (
    <Container className="mt-14">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold text-navy-900">{title}</h2>
        <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ice-600 hover:underline">
          View all <ArrowRightIcon className="size-4" />
        </Link>
      </div>
      {events.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-slate-600">{empty}</p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
    </Container>
  );
}
