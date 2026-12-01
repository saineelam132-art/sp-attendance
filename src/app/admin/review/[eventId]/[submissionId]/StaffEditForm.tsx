"use client";

/**
 * STAFF EDIT FORM — a coordinator corrects a volunteer's entry.
 * Same fields as the volunteer form, plus "Counts as" per day so the
 * coordinator can change ½ ↔ 1 by hand.
 */
import { useState } from "react";
import { Field, FormMessage, SmallButton, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import { customDayValue, formatDays, resolveDay, yearLabel } from "@/lib/attendance";
import type { Submission } from "@/lib/submissions";
import type { Branch, ClassSection, ClubEvent } from "@/lib/types";
import { staffUpdateSubmission } from "./actions";

type Row = {
  key: string;
  date: string;
  sessionId: string;
  startTime: string;
  endTime: string;
  dayValue: "auto" | "0.5" | "1";
};
let n = 0;

export function StaffEditForm({
  submission,
  initialDays,
  event,
  branches,
  sections,
}: {
  submission: Submission;
  initialDays: { date: string; sessionId: string; startTime: string; endTime: string; dayValue: number; overridden: boolean }[];
  event: ClubEvent;
  branches: Branch[];
  sections: ClassSection[];
}) {
  const { result, pending, onSubmit } = useActionForm(staffUpdateSubmission);
  const e = result.fieldErrors ?? {};

  const [branchId, setBranchId] = useState(submission.branchId);
  const [year, setYear] = useState(String(submission.year));
  const [section, setSection] = useState(submission.section);
  const sectionOptions = sections
    .filter((s) => s.branchId === branchId && String(s.year) === year)
    .sort((a, b) => a.section.localeCompare(b.section, "en", { numeric: true }));
  const branch = branches.find((b) => b.id === branchId);

  const [rows, setRows] = useState<Row[]>(() =>
    initialDays.map((d) => ({
      key: `r${++n}`,
      date: d.date,
      sessionId: d.sessionId,
      startTime: d.startTime,
      endTime: d.endTime,
      dayValue: d.overridden ? (d.dayValue === 1 ? "1" : "0.5") : "auto",
    })),
  );
  const update = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <input type="hidden" name="submissionId" value={submission.id} />
      <input type="hidden" name="days" value={JSON.stringify(rows.map(({ key: _k, ...r }) => r))} />

      <fieldset className="grid gap-4 rounded-2xl border border-navy-100 bg-white p-4 sm:grid-cols-2 sm:p-6">
        <legend className="px-1 text-lg font-bold text-navy-900">Volunteer details</legend>
        <Field label="Full name" htmlFor="fullName" error={e.fullName}>
          <input id="fullName" name="fullName" defaultValue={submission.fullName} className={inputClass} aria-invalid={Boolean(e.fullName)} />
        </Field>
        <Field label="Roll number" htmlFor="rollNo" error={e.rollNo}>
          <input id="rollNo" name="rollNo" defaultValue={submission.rollNo} className={`${inputClass} uppercase`} aria-invalid={Boolean(e.rollNo)} />
        </Field>
        <Field label="Branch" htmlFor="branchId" error={e.branchId}>
          <select id="branchId" name="branchId" value={branchId} onChange={(ev) => (setBranchId(ev.target.value), setSection(""))} className={inputClass}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Year" htmlFor="year" error={e.year}>
            <select id="year" name="year" value={year} onChange={(ev) => (setYear(ev.target.value), setSection(""))} className={inputClass}>
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={y}>
                  {yearLabel(y)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sem" htmlFor="semester" error={e.semester}>
            <select id="semester" name="semester" defaultValue={String(submission.semester)} className={inputClass}>
              <option value="1">I</option>
              <option value="2">II</option>
            </select>
          </Field>
          <Field label="Section" htmlFor="section" error={e.section}>
            <select id="section" name="section" value={section} onChange={(ev) => setSection(ev.target.value)} className={inputClass} aria-invalid={Boolean(e.section)}>
              <option value="">…</option>
              {sectionOptions.map((s) => (
                <option key={s.id} value={s.section}>
                  {branch?.code} {s.section}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Email" htmlFor="email" error={e.email}>
          <input id="email" name="email" type="email" defaultValue={submission.email} className={inputClass} />
        </Field>
        <Field label="Phone" htmlFor="phone" error={e.phone}>
          <input id="phone" name="phone" type="tel" defaultValue={submission.phone} className={inputClass} />
        </Field>
        <Field label="Team" htmlFor="teamId" error={e.teamId} className="sm:col-span-2">
          <select id="teamId" name="teamId" defaultValue={submission.teamId} className={inputClass}>
            {event.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4 sm:p-6">
        <legend className="px-1 text-lg font-bold text-navy-900">Days worked</legend>
        {e.days && <p className="text-sm font-medium text-red-700">{e.days}</p>}
        {rows.map((r, i) => {
          const session = event.sessions.find((s) => s.id === r.sessionId);
          const auto = resolveDay(r.date, session, r.startTime, r.endTime)?.dayValue;
          const err = e[`day-${i}`];
          return (
            <div key={r.key} className={`grid grid-cols-2 gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] ${err ? "border-red-300" : "border-navy-100"}`}>
              <Field label="Date" htmlFor={`${r.key}-d`}>
                <input id={`${r.key}-d`} type="date" value={r.date} onChange={(ev) => update(r.key, { date: ev.target.value })} className={inputClass} />
              </Field>
              <Field label="Session" htmlFor={`${r.key}-s`}>
                <select id={`${r.key}-s`} value={r.sessionId} onChange={(ev) => update(r.key, { sessionId: ev.target.value })} className={inputClass}>
                  <option value="">Choose…</option>
                  {event.sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
              {session?.isCustom ? (
                <>
                  <Field label="Start" htmlFor={`${r.key}-st`}>
                    <input id={`${r.key}-st`} type="time" value={r.startTime} onChange={(ev) => update(r.key, { startTime: ev.target.value })} className={inputClass} />
                  </Field>
                  <Field label="End" htmlFor={`${r.key}-et`}>
                    <input id={`${r.key}-et`} type="time" value={r.endTime} onChange={(ev) => update(r.key, { endTime: ev.target.value })} className={inputClass} />
                  </Field>
                </>
              ) : (
                <p className="col-span-2 self-end pb-3 text-sm text-slate-600">
                  {session ? `${session.startTime} – ${session.endTime}` : ""}
                </p>
              )}
              <Field label="Counts as" htmlFor={`${r.key}-v`}>
                <select id={`${r.key}-v`} value={r.dayValue} onChange={(ev) => update(r.key, { dayValue: ev.target.value as Row["dayValue"] })} className={inputClass}>
                  <option value="auto">
                    Auto{auto !== undefined ? ` (${formatDays(auto)})` : session?.isCustom && r.startTime && r.endTime > r.startTime ? ` (${formatDays(customDayValue(r.startTime, r.endTime))})` : ""}
                  </option>
                  <option value="0.5">½ day (by hand)</option>
                  <option value="1">1 day (by hand)</option>
                </select>
              </Field>
              <div className="flex items-end justify-end">
                {rows.length > 1 && (
                  <SmallButton tone="danger" onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} label={`Remove day ${i + 1}`}>
                    Remove
                  </SmallButton>
                )}
              </div>
              {err && <p className="col-span-full text-sm font-medium text-red-700">{err}</p>}
            </div>
          );
        })}
        <SmallButton
          onClick={() =>
            setRows((all) => [...all, { key: `r${++n}`, date: event.startDate, sessionId: event.sessions[0]?.id ?? "", startTime: "", endTime: "", dayValue: "auto" }])
          }
        >
          + Add day
        </SmallButton>
      </fieldset>

      <div className="space-y-3">
        <FormMessage result={result} />
        <SubmitButton pending={pending}>Save changes</SubmitButton>
      </div>
    </form>
  );
}
