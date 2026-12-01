import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { toSettings } from "@/lib/db-mappers";
import { todayInIndia } from "@/lib/format";
import { getAllLetterTemplates, signersFromSettings } from "@/lib/letters/data";
import { DEFAULT_TEMPLATES } from "@/lib/letters/templates";
import { LETTER_KIND_LABELS, type LetterKind } from "@/lib/letters/types";
import { createClient } from "@/lib/supabase/server";
import { TemplateEditor } from "./TemplateEditor";

export const metadata: Metadata = { title: "Letter templates" };

const KINDS: LetterKind[] = ["personal", "team", "section"];

/**
 * ADMIN: edit the wording of letters.
 * Choose the letter type, and either the DEFAULT (all events) or one event
 * (its own wording overrides the default).
 */
export default async function LetterTemplatesPage(props: PageProps<"/admin/letters">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const kind: LetterKind = KINDS.includes(sp.kind as LetterKind) ? (sp.kind as LetterKind) : "personal";
  const eventId = typeof sp.event === "string" ? sp.event : "";

  const supabase = await createClient();
  const [templates, { data: events }, { data: settingsRow }] = await Promise.all([
    getAllLetterTemplates(),
    supabase.from("events").select("id, name").order("start_date", { ascending: false }),
    supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  const event = (events ?? []).find((e) => e.id === eventId);

  const defaultT = templates.find((t) => t.kind === kind && t.eventId === null) ?? DEFAULT_TEMPLATES[kind];
  const override = event ? templates.find((t) => t.kind === kind && t.eventId === event.id) : undefined;
  const current = override ?? { ...defaultT, eventId: event?.id ?? null };
  const href = (k: LetterKind, ev: string) => `/admin/letters?kind=${k}${ev ? `&event=${ev}` : ""}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Letter templates</h1>
        <p className="text-slate-600">
          Change the wording without touching code. Letters already issued keep their wording; new letters use the saved template.
          {sp.reset && <span className="ml-1 font-semibold text-green-800">Reset to default.</span>}
        </p>
      </div>

      <nav aria-label="Letter type" className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Link
            key={k}
            href={href(k, eventId)}
            aria-current={k === kind ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${k === kind ? "bg-navy-900 text-white" : "bg-navy-50 text-navy-900 hover:bg-navy-100"}`}
          >
            {LETTER_KIND_LABELS[k]}
          </Link>
        ))}
      </nav>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="kind" value={kind} />
        <label className="block w-full min-w-0 sm:w-auto">
          <span className="mb-1 block text-sm font-semibold text-navy-900">Wording for</span>
          <select name="event" defaultValue={eventId} className="min-h-11 w-full max-w-full rounded-lg border border-slate-300 bg-white px-3 sm:w-auto">
            <option value="">Default — all events</option>
            {(events ?? []).map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {templates.some((t) => t.kind === kind && t.eventId === e.id) ? " (custom)" : ""}
              </option>
            ))}
          </select>
        </label>
        <button className="min-h-11 rounded-full border-2 border-navy-900 px-4 text-sm font-semibold text-navy-900 hover:bg-navy-50">Open</button>
      </form>
      {event && (
        <p className="rounded-lg bg-ice-50 p-3 text-sm text-ice-800">
          {override ? "This event has its own wording." : "This event uses the default wording. Saving here creates wording just for this event."}{" "}
          <Link href={`/admin/letters/${event.id}`} className="font-semibold underline">
            Go to this event&apos;s letters →
          </Link>
        </p>
      )}

      <TemplateEditor
        key={`${kind}-${eventId}`}
        template={current}
        isOverride={Boolean(override)}
        eventId={event?.id ?? ""}
        eventName={event?.name ?? "IoT in Modern Air Conditioning Systems"}
        signers={signersFromSettings(toSettings(settingsRow))}
        today={todayInIndia()}
      />
    </div>
  );
}
