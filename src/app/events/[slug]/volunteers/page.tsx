import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/Container";
import { UsersIcon } from "@/components/icons";
import { getEventBySlug } from "@/lib/events";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Volunteer wall" };

/**
 * VOLUNTEER WALL — a public thank-you: NAMES and TEAMS only.
 * Shown only when an admin ticks "Show public volunteer wall" on the event.
 * Data comes from the safe database view "public_volunteer_wall", which
 * never contains roll numbers, phone numbers or emails.
 */
export default async function VolunteerWallPage(props: PageProps<"/events/[slug]/volunteers">) {
  const { slug } = await props.params;
  const event = await getEventBySlug(slug);
  if (!event || !event.showVolunteerWall) notFound();

  let rows: { full_name: string; team_name: string }[] = [];
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.from("public_volunteer_wall").select("full_name, team_name").eq("event_id", event.id);
    rows = data ?? [];
  }

  // Group by team, in the event's team order.
  const teams = event.teams
    .map((t) => ({ name: t.name, people: rows.filter((r) => r.team_name === t.name).map((r) => r.full_name).sort((a, b) => a.localeCompare(b)) }))
    .filter((t) => t.people.length > 0);

  return (
    <Container className="py-10">
      <Link href={`/events/${event.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← {event.name}
      </Link>
      <h1 className="mt-1 text-3xl font-bold text-navy-900">Thank you, volunteers!</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        “{event.name}” happened because of these students, who gave their time to make it a success.
      </p>

      {teams.length === 0 ? (
        <p className="mt-8 rounded-xl bg-slate-50 p-6 text-slate-600">The volunteer list will appear here once entries are approved.</p>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <section key={t.name} className="rounded-2xl border border-navy-100 bg-white p-5" aria-labelledby={`team-${t.name}`}>
              <h2 id={`team-${t.name}`} className="flex items-center gap-2 font-bold text-navy-900">
                <UsersIcon className="size-5 text-ice-600" />
                {t.name}
                <span className="ml-auto rounded-full bg-ice-100 px-2 text-sm text-ice-800">{t.people.length}</span>
              </h2>
              <ul className="mt-3 space-y-1 text-navy-900">
                {t.people.map((name, i) => (
                  <li key={`${name}-${i}`}>{name}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Container>
  );
}
