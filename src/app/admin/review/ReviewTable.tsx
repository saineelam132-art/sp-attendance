"use client";

/**
 * REVIEW TABLE — what a coordinator uses to check volunteer submissions.
 *
 * Filters (status / team / date / search) work instantly in the browser.
 * Tick boxes + "Verify selected" make checking 30 entries quick.
 * Each card shows warnings the coordinator should look at first.
 */
import Link from "next/link";
import { startTransition, useActionState, useMemo, useState } from "react";
import { SubmissionStatusBadge, type SubmissionStatus } from "@/components/StatusBadge";
import { FormMessage, inputClass } from "@/components/ui/form";
import { initialResult } from "@/lib/action-result";
import { formatDays, shortDate, yearLabel } from "@/lib/attendance";
import { formatTime } from "@/lib/format";
import type { Submission } from "@/lib/submissions";
import type { StaffRole, Team } from "@/lib/types";
import { reviewSubmissions } from "./actions";

type Filter = "all" | SubmissionStatus;
const STATUS_TABS: { id: Filter; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "verified", label: "Verified" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

export function ReviewTable({
  eventId,
  submissions,
  warnings,
  teams,
  role,
}: {
  eventId: string;
  submissions: Submission[];
  warnings: Record<string, string[]>;
  teams: Team[];
  role: StaffRole;
}) {
  const [result, dispatch, pending] = useActionState(reviewSubmissions, initialResult);
  const canEdit = role !== "faculty";

  // ---------- filters ----------
  const [status, setStatus] = useState<Filter>(submissions.some((s) => s.status === "pending") ? "pending" : "all");
  const [teamId, setTeamId] = useState("");
  const [date, setDate] = useState("");
  const [search, setSearch] = useState("");
  const allDates = useMemo(() => [...new Set(submissions.flatMap((s) => s.days.map((d) => d.date)))].sort(), [submissions]);

  const counts = (f: Filter) =>
    submissions.filter((s) => f === "all" || s.status === f || (f === "approved" && s.status === "letter_issued")).length;

  const shown = submissions.filter((s) => {
    if (status !== "all" && s.status !== status && !(status === "approved" && s.status === "letter_issued")) return false;
    if (teamId && s.teamId !== teamId) return false;
    if (date && !s.days.some((d) => d.date === date)) return false;
    const q = search.trim().toLowerCase();
    if (q && !s.fullName.toLowerCase().includes(q) && !s.rollNo.toLowerCase().includes(q) && !s.referenceNo.toLowerCase().includes(q)) return false;
    return true;
  });

  // ---------- selection ----------
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const shownIds = shown.map((s) => s.id);
  const selectedShown = shownIds.filter((id) => selected.has(id));
  const allShownSelected = shown.length > 0 && selectedShown.length === shown.length;
  const toggle = (id: string) =>
    setSelected((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // ---------- run an action ----------
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  function run(op: "verify" | "reject" | "reset" | "approve", ids: string[], why = "") {
    const fd = new FormData();
    fd.set("op", op);
    fd.set("eventId", eventId);
    fd.set("reason", why);
    ids.forEach((id) => fd.append("ids", id));
    startTransition(() => dispatch(fd));
    setSelected(new Set());
    setRejectingId(null);
    setReason("");
  }

  const selectedPending = selectedShown.filter((id) => submissions.find((s) => s.id === id)?.status === "pending");
  const selectedVerified = selectedShown.filter((id) => submissions.find((s) => s.id === id)?.status === "verified");

  return (
    <div className="space-y-4">
      {/* ---------- Filters ---------- */}
      <nav aria-label="Filter by status" className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStatus(t.id)}
            aria-pressed={status === t.id}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold ${
              status === t.id ? "bg-navy-900 text-white" : "bg-navy-50 text-navy-900 hover:bg-navy-100"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 text-xs ${status === t.id ? "bg-white/20" : "bg-white"}`}>{counts(t.id)}</span>
          </button>
        ))}
      </nav>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="sr-only">Search</span>
          <input type="search" placeholder="Search name, roll no. or ref." value={search} onChange={(e) => setSearch(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="sr-only">Team</span>
          <select value={teamId} onChange={(e) => setTeamId(e.target.value)} className={inputClass}>
            <option value="">All teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Date</span>
          <select value={date} onChange={(e) => setDate(e.target.value)} className={inputClass}>
            <option value="">All dates</option>
            {allDates.map((d) => (
              <option key={d} value={d}>
                {shortDate(d)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* ---------- Bulk bar ---------- */}
      {canEdit && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-navy-100 bg-white/95 p-3 shadow-sm backdrop-blur">
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-navy-900">
            <input
              type="checkbox"
              className="size-5"
              checked={allShownSelected}
              onChange={() => setSelected(allShownSelected ? new Set() : new Set(shownIds))}
            />
            Select all shown ({shown.length})
          </label>
          <button
            type="button"
            disabled={pending || selectedPending.length === 0}
            onClick={() => run("verify", selectedPending)}
            className="min-h-11 rounded-full bg-ice-600 px-4 text-sm font-semibold text-white hover:bg-ice-800 disabled:opacity-40"
          >
            Verify selected ({selectedPending.length})
          </button>
          {role === "admin" && (
            <button
              type="button"
              disabled={pending || selectedVerified.length === 0}
              onClick={() => run("approve", selectedVerified)}
              className="min-h-11 rounded-full bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-40"
            >
              Approve selected ({selectedVerified.length})
            </button>
          )}
          {pending && <span className="text-sm text-slate-600">Saving…</span>}
        </div>
      )}
      <FormMessage result={result} />

      {/* ---------- Cards ---------- */}
      {shown.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-slate-600">No submissions match these filters.</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((s) => {
            const w = warnings[s.id] ?? [];
            return (
              <li key={s.id} className={`rounded-2xl border bg-white p-4 ${selected.has(s.id) ? "border-ice-500 ring-2 ring-ice-200" : "border-navy-100"}`}>
                <div className="flex gap-3">
                  {canEdit && (
                    <input
                      type="checkbox"
                      aria-label={`Select ${s.fullName}`}
                      checked={selected.has(s.id)}
                      onChange={() => toggle(s.id)}
                      className="mt-1 size-5 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-navy-900">{s.fullName}</p>
                        <p className="text-sm text-slate-600">
                          {s.rollNo} · {yearLabel(s.year)}, {s.branchCode} {s.section} · {s.teamName}
                        </p>
                      </div>
                      <SubmissionStatusBadge status={s.status} />
                    </div>

                    <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      {s.days.map((d) => (
                        <li key={d.id} className="rounded-md bg-ice-50 px-2 py-1 text-navy-900">
                          {shortDate(d.date)} · {d.sessionLabel} {formatTime(d.startTime)}–{formatTime(d.endTime)} ·{" "}
                          <strong>{formatDays(d.dayValue)}</strong>
                          {d.overridden && " (edited)"}
                        </li>
                      ))}
                      <li className="rounded-md bg-navy-900 px-2 py-1 font-semibold text-white">Total {formatDays(s.totalDays)}</li>
                    </ul>

                    {w.length > 0 && (
                      <ul className="mt-2 space-y-0.5 rounded-lg bg-flame-50 px-3 py-2 text-xs text-flame-800">
                        {w.map((x) => (
                          <li key={x}>⚠ {x}</li>
                        ))}
                      </ul>
                    )}
                    {s.status === "rejected" && s.rejectionReason && (
                      <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">Rejected: {s.rejectionReason}</p>
                    )}

                    <p className="mt-2 text-xs text-slate-500">
                      Ref {s.referenceNo} · {s.email} · {s.phone}
                      {s.verifiedByName && ` · Verified by ${s.verifiedByName}`}
                      {s.certificatePath && (
                        <>
                          {" · "}
                          <a href={`/admin/certificate/${s.id}`} target="_blank" rel="noopener" className="font-semibold text-ice-800 underline">
                            View certificate
                          </a>
                        </>
                      )}
                    </p>

                    {/* ---------- Row actions ---------- */}
                    {canEdit && rejectingId !== s.id && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {s.status === "pending" && (
                          <ActionButton onClick={() => run("verify", [s.id])} disabled={pending} tone="sky">
                            ✓ Verify
                          </ActionButton>
                        )}
                        {role === "admin" && s.status === "verified" && (
                          <ActionButton onClick={() => run("approve", [s.id])} disabled={pending} tone="navy">
                            Approve
                          </ActionButton>
                        )}
                        {(s.status === "pending" || s.status === "verified") && (
                          <ActionButton onClick={() => setRejectingId(s.id)} disabled={pending} tone="orange">
                            Reject…
                          </ActionButton>
                        )}
                        {(s.status === "verified" || s.status === "rejected") && (
                          <ActionButton onClick={() => run("reset", [s.id])} disabled={pending} tone="plain">
                            Undo (back to pending)
                          </ActionButton>
                        )}
                        {(s.status === "pending" || s.status === "verified" || s.status === "rejected" || role === "admin") && (
                          <Link
                            href={`/admin/review/${eventId}/${s.id}`}
                            className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-ice-800 hover:bg-ice-50"
                          >
                            Edit
                          </Link>
                        )}
                      </div>
                    )}

                    {rejectingId === s.id && (
                      <div className="mt-3 space-y-2 rounded-xl border border-flame-300 bg-flame-50 p-3">
                        <label htmlFor={`reason-${s.id}`} className="block text-sm font-semibold text-navy-900">
                          Why is this rejected? The volunteer will see this.
                        </label>
                        <textarea
                          id={`reason-${s.id}`}
                          rows={2}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. You weren't on the 30/10 duty list — please remove that day."
                          className={inputClass}
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <ActionButton onClick={() => run("reject", [s.id], reason)} disabled={pending || reason.trim().length < 5} tone="orange">
                            Reject
                          </ActionButton>
                          <ActionButton onClick={() => setRejectingId(null)} tone="plain">
                            Cancel
                          </ActionButton>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ActionButton({
  onClick,
  disabled,
  tone,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  tone: "sky" | "navy" | "orange" | "plain";
  children: React.ReactNode;
}) {
  const styles = {
    sky: "bg-ice-600 text-white hover:bg-ice-800",
    navy: "bg-navy-900 text-white hover:bg-navy-800",
    orange: "bg-flame-400 text-navy-950 hover:bg-flame-300",
    plain: "text-navy-900 hover:bg-navy-50",
  }[tone];
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold disabled:opacity-40 ${styles}`}>
      {children}
    </button>
  );
}
