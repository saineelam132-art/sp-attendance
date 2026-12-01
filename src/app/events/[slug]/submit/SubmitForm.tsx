"use client";

/**
 * VOLUNTEER ATTENDANCE FORM + LIVE LETTER PREVIEW
 *
 * Everything the volunteer types is kept in React "state", so the letter
 * preview can update on every key press. On submit we first run the same
 * checks as the server (instant feedback); if they pass, the server
 * action saves it.
 */
import Link from "next/link";
import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";
import { LetterView } from "@/components/letters/LetterView";
import { Field, FormMessage, SmallButton, inputClass } from "@/components/ui/form";
import { initialResult } from "@/lib/action-result";
import { customDayValue, formatDays, resolveDay, yearLabel } from "@/lib/attendance";
import { formatDay } from "@/lib/format";
import { buildPersonalLetter, type Signers } from "@/lib/letters/build";
import type { LetterTemplate } from "@/lib/letters/types";
import { cleanName, cleanRollNo, validateSubmission, type DayInput } from "@/lib/submission";
import type { AppSettings, Branch, ClassSection, ClubEvent } from "@/lib/types";
import { updateMySubmission } from "@/app/check-status/actions";
import { submitAttendance, type SubmitResult } from "./actions";

type DayRow = DayInput & { key: string };
let rowCounter = 0;
const newKey = () => `day-${++rowCounter}`;

/** The day after "YYYY-MM-DD". */
function nextDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** The form's text fields. */
export type FormValues = {
  fullName: string;
  rollNo: string;
  branchId: string;
  year: string;
  semester: string;
  section: string;
  email: string;
  phone: string;
  teamId: string;
};

/** Passed in when a volunteer is EDITING an existing submission. */
export type EditMode = { referenceNo: string; values: FormValues; days: DayInput[] };

export function SubmitForm({
  event,
  branches,
  sections,
  settings,
  today,
  edit,
  template,
  signers,
}: {
  event: ClubEvent;
  branches: Branch[];
  sections: ClassSection[];
  settings: AppSettings;
  today: string;
  edit?: EditMode;
  /** The personal-letter wording (for the live preview). */
  template: LetterTemplate;
  signers: Signers;
}) {
  const [result, dispatch, pending] = useActionState(edit ? updateMySubmission : submitAttendance, initialResult as SubmitResult);

  // ---------------- Form state ----------------
  const [f, setF] = useState<FormValues>(
    edit?.values ?? { fullName: "", rollNo: "", branchId: "", year: "", semester: "", section: "", email: "", phone: "", teamId: "" },
  );
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF((old) => ({ ...old, [key]: e.target.value }));

  // Start with one day: the event's first day, "Full Day" if that session exists.
  const defaultSession = event.sessions.find((s) => /full/i.test(s.label)) ?? event.sessions[0];
  const [days, setDays] = useState<DayRow[]>(() =>
    edit
      ? edit.days.map((d) => ({ ...d, key: newKey() }))
      : [{ key: newKey(), date: event.startDate, sessionId: defaultSession?.id ?? "", startTime: "", endTime: "" }],
  );
  const updateDay = (key: string, patch: Partial<DayRow>) => setDays((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const [confirmed, setConfirmed] = useState(false);
  const [attempted, setAttempted] = useState(false); // show errors only after the first "Submit"
  const formRef = useRef<HTMLFormElement>(null);

  // ---------------- Derived values ----------------
  const branch = branches.find((b) => b.id === f.branchId);
  const sectionOptions = sections
    .filter((s) => s.branchId === f.branchId && String(s.year) === f.year)
    .sort((a, b) => a.section.localeCompare(b.section, "en", { numeric: true }));
  const chosenSection = sectionOptions.find((s) => s.section === f.section);
  const team = event.teams.find((t) => t.id === f.teamId);

  const input = { ...f, days: days.map(({ key: _k, ...d }) => d), confirmed };
  const check = validateSubmission(input, { event, branches, sections, settings });
  const clientErrors = attempted && !check.ok ? check.errors : {};
  // Server errors (e.g. "already submitted") show until the next attempt.
  const errors = { ...(result.fieldErrors ?? {}), ...clientErrors };

  // Days that are complete enough to show on the preview.
  const previewDays = days
    .map((d) => resolveDay(d.date, event.sessions.find((s) => s.id === d.sessionId), d.startTime, d.endTime))
    .filter((d) => d !== null);

  // Rebuilt on every key press — it's quick.
  const letter = buildPersonalLetter(
    {
        fullName: cleanName(f.fullName),
        rollNo: cleanRollNo(f.rollNo),
        branchCode: branch?.code ?? "",
        branchName: branch?.name ?? "",
        year: Number(f.year),
        semester: Number(f.semester),
        section: f.section,
        teamName: team?.name ?? "",
        eventName: event.name,
        facultyAdvisorName: chosenSection?.facultyAdvisorName ?? "",
        hodName: branch?.hodName ?? "",
        days: previewDays,
        issueDate: today,
      },
    template,
    signers,
  );

  // ---------------- Submit ----------------
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAttempted(true);
    if (!check.ok) {
      // Jump to the first problem so phone users can see it.
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    const formData = new FormData(e.currentTarget);
    formData.set("days", JSON.stringify(input.days));
    startTransition(() => dispatch(formData));
  }

  // ---------------- Success screen ----------------
  if (result.ok && result.referenceNo) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-green-200 bg-green-50 p-6 text-center sm:p-8" role="status">
        <p className="text-4xl" aria-hidden="true">
          ✅
        </p>
        <h2 className="mt-2 text-2xl font-bold text-navy-900">{edit ? "Changes saved!" : "Thank you for volunteering!"}</h2>
        <p className="mt-2 text-slate-700">
          {edit ? "Your submission is back in the queue for a coordinator to verify." : "Your attendance is now waiting for a coordinator to verify it."}
        </p>
        <p className="mt-6 text-sm font-semibold text-slate-600 uppercase">Your reference number</p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-navy-900">{result.referenceNo}</p>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(result.referenceNo!)}
          className="mt-2 min-h-11 rounded-full px-4 text-sm font-semibold text-ice-800 hover:bg-white"
        >
          Copy reference number
        </button>
        <p className="mt-4 text-sm text-slate-700">
          {result.emailSent
            ? `We've emailed it to ${result.email}.`
            : "Please save this number (take a screenshot) — you'll need it with your roll number to check your status."}
          {result.message.includes("(") && <span className="block">{result.message.slice(result.message.indexOf("("))}</span>}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={`/check-status?roll=${encodeURIComponent(f.rollNo)}&ref=${encodeURIComponent(result.referenceNo)}`}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-flame-400 px-5 font-semibold text-navy-950 hover:bg-flame-300">
            Check my status
          </Link>
          <Link href={`/events/${event.slug}`} className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-navy-900 px-5 font-semibold text-navy-900 hover:bg-white">
            Back to event
          </Link>
        </div>
      </div>
    );
  }

  // ---------------- The form ----------------
  const yearOptions = [1, 2, 3, 4];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
        <input type="hidden" name="eventSlug" value={event.slug} />
        {edit && (
          <>
            <input type="hidden" name="referenceNo" value={edit.referenceNo} />
            <input type="hidden" name="originalRollNo" value={edit.values.rollNo} />
          </>
        )}
        {/* Spam trap: hidden from people, robots fill it in */}
        <div className="hidden" aria-hidden="true">
          <label>
            Website <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <a href="#letter-preview" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 underline lg:hidden">
          Jump to my letter preview ↓
        </a>

        {/* ---------- About you ---------- */}
        <Box title="1. About you">
          <Field label="Full name (as in college records)" htmlFor="fullName" error={errors.fullName} required>
            <input id="fullName" name="fullName" value={f.fullName} onChange={set("fullName")} autoComplete="name" className={inputClass} aria-invalid={Boolean(errors.fullName)} />
          </Field>
          <Field label="Roll number" htmlFor="rollNo" error={errors.rollNo} hint={settings.rollNoHint} required>
            <input
              id="rollNo"
              name="rollNo"
              value={f.rollNo}
              onChange={(e) => setF((o) => ({ ...o, rollNo: e.target.value.toUpperCase() }))}
              readOnly={Boolean(edit)} // the roll number can't change when editing
              autoCapitalize="characters"
              autoComplete="off"
              className={`${inputClass} uppercase`}
              aria-invalid={Boolean(errors.rollNo)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Branch" htmlFor="branchId" error={errors.branchId} required className="col-span-2 sm:col-span-1">
              <select
                id="branchId"
                name="branchId"
                value={f.branchId}
                onChange={(e) => setF((o) => ({ ...o, branchId: e.target.value, section: "" }))}
                className={inputClass}
                aria-invalid={Boolean(errors.branchId)}
              >
                <option value="">Choose…</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Year" htmlFor="year" error={errors.year} required className="col-span-2 sm:col-span-1">
              <select id="year" name="year" value={f.year} onChange={(e) => setF((o) => ({ ...o, year: e.target.value, section: "" }))} className={inputClass} aria-invalid={Boolean(errors.year)}>
                <option value="">Choose…</option>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {yearLabel(y)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Semester" htmlFor="semester" error={errors.semester} required>
              <select id="semester" name="semester" value={f.semester} onChange={set("semester")} className={inputClass} aria-invalid={Boolean(errors.semester)}>
                <option value="">Choose…</option>
                <option value="1">Semester I</option>
                <option value="2">Semester II</option>
              </select>
            </Field>
            <Field
              label="Section"
              htmlFor="section"
              error={errors.section}
              hint={!f.branchId || !f.year ? "Choose branch and year first" : undefined}
              required
            >
              <select
                id="section"
                name="section"
                value={f.section}
                onChange={set("section")}
                disabled={!f.branchId || !f.year}
                className={inputClass}
                aria-invalid={Boolean(errors.section)}
              >
                <option value="">Choose…</option>
                {sectionOptions.map((s) => (
                  <option key={s.id} value={s.section}>
                    {branch?.code} {s.section}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Email" htmlFor="email" error={errors.email} hint="We'll send your reference number here." required>
            <input id="email" name="email" type="email" inputMode="email" value={f.email} onChange={set("email")} autoComplete="email" className={inputClass} aria-invalid={Boolean(errors.email)} />
          </Field>
          <Field label="Phone number" htmlFor="phone" error={errors.phone} required>
            <input id="phone" name="phone" type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="98765 43210" className={inputClass} aria-invalid={Boolean(errors.phone)} />
          </Field>
        </Box>

        {/* ---------- Team ---------- */}
        <Box title="2. Your team">
          <fieldset aria-invalid={Boolean(errors.teamId)} tabIndex={-1} className="space-y-2">
            <legend className="sr-only">Team</legend>
            {event.teams.map((t) => (
              <label
                key={t.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 ${
                  f.teamId === t.id ? "border-ice-500 bg-ice-50" : "border-slate-300"
                }`}
              >
                <input type="radio" name="teamId" value={t.id} checked={f.teamId === t.id} onChange={set("teamId")} className="size-5" />
                <span className="font-medium text-navy-900">{t.name}</span>
              </label>
            ))}
          </fieldset>
          {errors.teamId && <p className="text-sm font-medium text-red-700">{errors.teamId}</p>}
        </Box>

        {/* ---------- Days worked ---------- */}
        <Box title="3. Days you worked">
          <p className="-mt-2 text-sm text-slate-600">
            Any day from <strong>{formatDay(event.workPeriodStart)}</strong> to <strong>{formatDay(event.workPeriodEnd)}</strong>, including preparation days.
          </p>
          {errors.days && <p role="alert" className="text-sm font-medium text-red-700">{errors.days}</p>}
          <ol className="space-y-3">
            {days.map((d, i) => {
              const session = event.sessions.find((s) => s.id === d.sessionId);
              const err = errors[`day-${i}`];
              return (
                <li key={d.key} className={`rounded-xl border p-3 ${err ? "border-red-300 bg-red-50/40" : "border-navy-100"}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-navy-900">Day {i + 1}</p>
                    {days.length > 1 && (
                      <SmallButton tone="danger" onClick={() => setDays((rows) => rows.filter((r) => r.key !== d.key))} label={`Remove day ${i + 1}`}>
                        Remove
                      </SmallButton>
                    )}
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-3">
                    <Field label="Date" htmlFor={`${d.key}-date`}>
                      <input
                        id={`${d.key}-date`}
                        type="date"
                        min={event.workPeriodStart}
                        max={event.workPeriodEnd}
                        value={d.date}
                        onChange={(e) => updateDay(d.key, { date: e.target.value })}
                        className={inputClass}
                        aria-invalid={Boolean(err)}
                      />
                    </Field>
                    <Field label="Session" htmlFor={`${d.key}-session`}>
                      <select id={`${d.key}-session`} value={d.sessionId} onChange={(e) => updateDay(d.key, { sessionId: e.target.value })} className={inputClass}>
                        <option value="">Choose…</option>
                        {event.sessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    {session?.isCustom && (
                      <>
                        <Field label="Start time" htmlFor={`${d.key}-start`}>
                          <input id={`${d.key}-start`} type="time" value={d.startTime} onChange={(e) => updateDay(d.key, { startTime: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="End time" htmlFor={`${d.key}-end`}>
                          <input id={`${d.key}-end`} type="time" value={d.endTime} onChange={(e) => updateDay(d.key, { endTime: e.target.value })} className={inputClass} />
                        </Field>
                      </>
                    )}
                  </div>
                  {session?.isCustom && d.startTime && d.endTime && d.endTime > d.startTime && (
                    <p className="mt-2 text-xs text-slate-600">Counts as {formatDays(customDayValue(d.startTime, d.endTime))} day (under 4 hours = ½ day).</p>
                  )}
                  {err && <p className="mt-2 text-sm font-medium text-red-700">{err}</p>}
                </li>
              );
            })}
          </ol>
          <SmallButton
            onClick={() =>
              setDays((rows) => {
                const last = rows[rows.length - 1];
                const date = last?.date && nextDay(last.date) <= event.workPeriodEnd ? nextDay(last.date) : "";
                return [...rows, { key: newKey(), date, sessionId: last?.sessionId ?? "", startTime: "", endTime: "" }];
              })
            }
          >
            + Add another day
          </SmallButton>
        </Box>

        {/* ---------- Certificate ---------- */}
        <Box title="4. Participation certificate (optional)">
          <Field label="Upload certificate" htmlFor="certificate" error={errors.certificate} hint="Only if the club has already given you one. PDF, JPG or PNG, up to 2 MB.">
            <input id="certificate" name="certificate" type="file" accept="application/pdf,image/jpeg,image/png" className="block min-h-11 w-full text-sm" />
          </Field>
        </Box>

        {/* ---------- Confirm + submit ---------- */}
        <div className="space-y-4">
          <label className={`flex min-h-12 items-start gap-3 rounded-xl border p-3 ${errors.confirmed ? "border-red-300 bg-red-50/40" : "border-navy-100"}`}>
            <input
              type="checkbox"
              name="confirmed"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 size-5 shrink-0"
              aria-invalid={Boolean(errors.confirmed)}
            />
            <span className="text-sm text-navy-900">I confirm these details are correct.</span>
          </label>
          {errors.confirmed && <p className="text-sm font-medium text-red-700">{errors.confirmed}</p>}
          <FormMessage result={result.ok ? initialResult : result} />
          {attempted && !check.ok && <p className="text-sm font-medium text-red-700">Please fix the fields marked in red.</p>}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-flame-400 px-6 text-lg font-bold text-navy-950 hover:bg-flame-300 disabled:opacity-60"
          >
            {pending ? "Saving…" : edit ? "Save and resubmit" : "Submit attendance"}
          </button>
        </div>
      </form>

      {/* ---------- Live preview ---------- */}
      <section id="letter-preview" aria-labelledby="preview-heading" className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto" tabIndex={0}>
        <h2 id="preview-heading" className="mb-1 text-lg font-bold text-navy-900">
          Your letter preview
        </h2>
        <p className="mb-3 text-sm text-slate-600">Updates as you type. This is the letter you&apos;ll get once it&apos;s approved.</p>
        <div className="-mx-4 bg-slate-100 px-2 py-4 sm:mx-0 sm:rounded-2xl sm:p-4">
          <LetterView doc={letter} />
        </div>
      </section>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-navy-100 bg-white p-4 sm:p-5">
      <h2 className="text-lg font-bold text-navy-900">{title}</h2>
      {children}
    </section>
  );
}
