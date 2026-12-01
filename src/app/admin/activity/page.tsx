import type { Metadata } from "next";
import Link from "next/link";
import { inputClass } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Activity log" };

const PAGE_SIZE = 100;

/** What kinds of actions can be filtered (the first part of the action name). */
const AREAS = [
  { id: "", label: "Everything" },
  { id: "submission", label: "Verify / reject / approve / edit" },
  { id: "letters", label: "Letters issued / emailed / approved" },
  { id: "event", label: "Events" },
  { id: "staff", label: "Staff accounts" },
  { id: "template", label: "Letter templates" },
  { id: "settings", label: "Settings, branches, signatures" },
];

/**
 * ADMIN: ACTIVITY LOG — who did what, and when (newest first).
 * Written automatically by the website; nobody can edit it from here.
 */
export default async function ActivityPage(props: PageProps<"/admin/activity">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const area = typeof sp.area === "string" ? sp.area : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const before = typeof sp.before === "string" && /^\d+$/.test(sp.before) ? Number(sp.before) : null;

  const supabase = await createClient();
  let query = supabase.from("activity_log").select("*").order("id", { ascending: false }).limit(PAGE_SIZE);
  if (area === "settings") query = query.or("action.like.settings.%,action.like.branches.%,action.like.sections.%,action.like.signature.%");
  else if (area) query = query.like("action", `${area}.%`);
  // Remove characters that have a special meaning in the database filter.
  const safeQ = q.replace(/[%,()"\\*:]/g, " ");
  if (safeQ.trim()) query = query.or(`summary.ilike.%${safeQ}%,actor_name.ilike.%${safeQ}%`);
  if (before) query = query.lt("id", before);
  const { data: rows, error } = await query;

  const last = rows && rows.length === PAGE_SIZE ? rows[rows.length - 1].id : null;
  const params = (extra: Record<string, string>) => new URLSearchParams({ ...(area ? { area } : {}), ...(q ? { q } : {}), ...extra }).toString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Activity log</h1>
        <p className="text-slate-600">Every important action on the site, newest first. It can&apos;t be edited.</p>
      </div>

      <form method="get" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-navy-900">Show</span>
          <select name="area" defaultValue={area} className={inputClass}>
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-navy-900">Search (name or words)</span>
          <input name="q" defaultValue={q} className={inputClass} placeholder="e.g. Kedar, rejected, IoT" />
        </label>
        <button className="min-h-11 rounded-full bg-flame-400 px-6 font-semibold text-navy-950 hover:bg-flame-300">Filter</button>
      </form>

      {error && <p className="rounded-lg bg-red-50 p-3 text-red-800">Could not load the log: {error.message}</p>}

      <ol className="divide-y divide-navy-100 rounded-2xl border border-navy-100 bg-white">
        {(rows ?? []).map((r) => (
          <li key={r.id} className="grid gap-1 p-3 sm:grid-cols-[11rem_10rem_1fr] sm:gap-4">
            <time className="text-sm text-slate-500" dateTime={r.created_at}>
              {formatDateTime(r.created_at)}
            </time>
            <span className="text-sm font-semibold text-navy-900">{r.actor_name || "—"}</span>
            <span className="text-sm text-slate-800">
              {r.summary || r.action} <span className="ml-1 rounded bg-slate-100 px-1.5 text-xs text-slate-500">{r.action}</span>
            </span>
          </li>
        ))}
        {(rows ?? []).length === 0 && <li className="p-6 text-center text-slate-600">Nothing found.</li>}
      </ol>

      <div className="flex gap-3">
        {before && (
          <Link href={`/admin/activity?${params({})}`} className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-ice-800 hover:bg-ice-50">
            ← Newest
          </Link>
        )}
        {last && (
          <Link href={`/admin/activity?${params({ before: String(last) })}`} className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-ice-800 hover:bg-ice-50">
            Older →
          </Link>
        )}
      </div>
    </div>
  );
}
