"use client";

/**
 * EVENT FORM — create or edit an event, its teams, sessions and coordinators.
 *
 * Teams and sessions are kept in React "state" (so rows can be added and
 * removed), then sent to the server as JSON in hidden fields.
 */
import { useState } from "react";
import { Field, FormMessage, SmallButton, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import { DEFAULT_SESSIONS, DEFAULT_TEAM_NAMES } from "@/lib/defaults";
import { toIstInputValue } from "@/lib/format";
import type { ClubEvent, StaffProfile } from "@/lib/types";
import { deleteEvent, saveEvent } from "./actions";

type TeamRow = { key: string; id?: string; name: string; coordinatorName: string; coordinatorTitle: string };
type SessionRow = {
  key: string;
  id?: string;
  label: string;
  isCustom: boolean;
  startTime: string | null;
  endTime: string | null;
  dayValue: 0.5 | 1 | null;
};

/** "IoT Workshop 2026!" → "iot-workshop-2026" */
function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** A unique key for each row so React can track it. */
let rowCounter = 0;
const newKey = () => `row-${++rowCounter}`;

export function EventForm({
  event,
  coordinators,
  assignedCoordinatorIds = [],
}: {
  event: ClubEvent | null;
  /** All active coordinator accounts (to tick). */
  coordinators: StaffProfile[];
  /** Coordinators already assigned to this event. */
  assignedCoordinatorIds?: string[];
}) {
  const { result, pending, onSubmit } = useActionForm(saveEvent);
  const errors = result.fieldErrors ?? {};

  const [name, setName] = useState(event?.name ?? "");
  const [slug, setSlug] = useState(event?.slug ?? "");
  // For a new event, the web address follows the name until the admin edits it.
  const [slugTouched, setSlugTouched] = useState(Boolean(event));

  const [teams, setTeams] = useState<TeamRow[]>(() =>
    event
      ? event.teams.map((t) => ({ key: newKey(), ...t }))
      : DEFAULT_TEAM_NAMES.map((n) => ({ key: newKey(), name: n, coordinatorName: "", coordinatorTitle: "" })),
  );
  const [sessions, setSessions] = useState<SessionRow[]>(() =>
    (event?.sessions ?? DEFAULT_SESSIONS).map((s) => ({
      key: newKey(),
      id: event ? s.id : undefined, // defaults have fake ids — don't send them
      label: s.label,
      isCustom: s.isCustom,
      startTime: s.startTime,
      endTime: s.endTime,
      dayValue: s.dayValue as 0.5 | 1 | null,
    })),
  );

  const updateTeam = (key: string, patch: Partial<TeamRow>) =>
    setTeams((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const updateSession = (key: string, patch: Partial<SessionRow>) =>
    setSessions((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  // Default dates for a new event.
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="space-y-8">
        <input type="hidden" name="id" value={event?.id ?? ""} />
        {/* Remove the internal "key" before sending rows to the server */}
        <input type="hidden" name="teams" value={JSON.stringify(teams.map(({ key: _k, ...t }) => t))} />
        <input type="hidden" name="sessions" value={JSON.stringify(sessions.map(({ key: _k, ...s }) => s))} />

        {/* ---------------- Basic details ---------------- */}
        <Section title="Event details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Event name" htmlFor="name" error={errors.name} required className="sm:col-span-2">
              <input
                id="name"
                name="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className={inputClass}
                aria-invalid={Boolean(errors.name)}
                required
              />
            </Field>
            <Field
              label="Web address"
              htmlFor="slug"
              error={errors.slug}
              hint={`The page will be /events/${slug || "…"}`}
              required
              className="sm:col-span-2"
            >
              <input
                id="slug"
                name="slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                className={inputClass}
                aria-invalid={Boolean(errors.slug)}
                required
              />
            </Field>
            <Field label="Short description (shown on event cards)" htmlFor="shortDescription" error={errors.shortDescription} className="sm:col-span-2">
              <input id="shortDescription" name="shortDescription" defaultValue={event?.shortDescription} maxLength={200} className={inputClass} />
            </Field>
            <Field
              label="Full description"
              htmlFor="description"
              hint="Leave an empty line between paragraphs."
              className="sm:col-span-2"
            >
              <textarea id="description" name="description" rows={5} defaultValue={event?.description} className={inputClass} />
            </Field>
            <Field label="Venue" htmlFor="venue" error={errors.venue} required className="sm:col-span-2">
              <input id="venue" name="venue" defaultValue={event?.venue} className={inputClass} required aria-invalid={Boolean(errors.venue)} />
            </Field>
            <Field label="Status" htmlFor="status" hint="Closed = finished and no more submissions.">
              <select id="status" name="status" defaultValue={event?.status ?? "upcoming"} className={inputClass}>
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="closed">Closed</option>
              </select>
            </Field>
            <div className="flex items-end">
              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-navy-900">
                <input type="checkbox" name="showVolunteerWall" defaultChecked={event?.showVolunteerWall} className="size-5" />
                Show public volunteer wall (names + teams only)
              </label>
            </div>
          </div>
        </Section>

        {/* ---------------- Poster ---------------- */}
        <Section title="Poster / banner image (optional)">
          {event?.bannerUrl && (
            <div className="mb-3 flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- small admin preview */}
              <img src={event.bannerUrl} alt="Current poster" className="h-20 rounded-lg object-cover" />
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="removeBanner" className="size-5" /> Remove current poster
              </label>
            </div>
          )}
          <Field label="Upload a new image" htmlFor="banner" hint="JPG, PNG or WebP, up to 2 MB. Wide images look best." error={errors.banner}>
            <input id="banner" name="banner" type="file" accept="image/jpeg,image/png,image/webp" className="block min-h-11 w-full text-sm" />
          </Field>
        </Section>

        {/* ---------------- Dates ---------------- */}
        <Section title="Dates">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Event start date" htmlFor="startDate" error={errors.startDate} required>
              <input id="startDate" name="startDate" type="date" defaultValue={event?.startDate ?? today} className={inputClass} required />
            </Field>
            <Field label="Event end date" htmlFor="endDate" error={errors.endDate} hint="Same as start for a one-day event." required>
              <input id="endDate" name="endDate" type="date" defaultValue={event?.endDate ?? today} className={inputClass} required />
            </Field>
            <Field
              label="Volunteer work period: from"
              htmlFor="workPeriodStart"
              error={errors.workPeriodStart}
              hint="Include preparation days. Volunteers can only enter dates in this period."
              required
            >
              <input id="workPeriodStart" name="workPeriodStart" type="date" defaultValue={event?.workPeriodStart ?? today} className={inputClass} required />
            </Field>
            <Field label="Volunteer work period: to" htmlFor="workPeriodEnd" error={errors.workPeriodEnd} required>
              <input id="workPeriodEnd" name="workPeriodEnd" type="date" defaultValue={event?.workPeriodEnd ?? today} className={inputClass} required />
            </Field>
            <Field label="Submissions open (India time)" htmlFor="submissionOpensAt" error={errors.submissionOpensAt} required>
              <input
                id="submissionOpensAt"
                name="submissionOpensAt"
                type="datetime-local"
                defaultValue={event ? toIstInputValue(event.submissionOpensAt) : `${today}T09:00`}
                className={inputClass}
                required
              />
            </Field>
            <Field
              label="Submissions close (India time)"
              htmlFor="submissionClosesAt"
              error={errors.submissionClosesAt}
              hint="Example: 3 days after the event."
              required
            >
              <input
                id="submissionClosesAt"
                name="submissionClosesAt"
                type="datetime-local"
                defaultValue={event ? toIstInputValue(event.submissionClosesAt) : `${today}T23:59`}
                className={inputClass}
                required
              />
            </Field>
          </div>
        </Section>

        {/* ---------------- Teams ---------------- */}
        <Section
          title="Teams"
          description="The coordinator's name and title appear as the “FROM” on that team's letter."
          error={errors.teams}
        >
          <ul className="space-y-3">
            {teams.map((t, i) => (
              <li key={t.key} className="rounded-xl border border-navy-100 p-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label={`Team ${i + 1} name`} htmlFor={`${t.key}-name`}>
                    <input id={`${t.key}-name`} value={t.name} onChange={(e) => updateTeam(t.key, { name: e.target.value })} className={inputClass} />
                  </Field>
                  <Field label="Coordinator name" htmlFor={`${t.key}-cn`}>
                    <input
                      id={`${t.key}-cn`}
                      value={t.coordinatorName}
                      placeholder="P. S. Kedar"
                      onChange={(e) => updateTeam(t.key, { coordinatorName: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Coordinator title" htmlFor={`${t.key}-ct`}>
                    <input
                      id={`${t.key}-ct`}
                      value={t.coordinatorTitle}
                      placeholder="Joint Digital Media Coordinator"
                      onChange={(e) => updateTeam(t.key, { coordinatorTitle: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <div className="mt-1 text-right">
                  <SmallButton tone="danger" onClick={() => setTeams((rows) => rows.filter((r) => r.key !== t.key))} label={`Remove team ${t.name}`}>
                    Remove
                  </SmallButton>
                </div>
              </li>
            ))}
          </ul>
          <SmallButton onClick={() => setTeams((rows) => [...rows, { key: newKey(), name: "", coordinatorName: "", coordinatorTitle: "" }])}>
            + Add team
          </SmallButton>
        </Section>

        {/* ---------------- Sessions ---------------- */}
        <Section
          title="Sessions"
          description="Custom = the volunteer types their own times; it counts as ½ day under 4 hours, 1 day for 4 hours or more."
          error={errors.sessions}
        >
          <ul className="space-y-3">
            {sessions.map((s) => (
              <li key={s.key} className="rounded-xl border border-navy-100 p-3">
                <div className="grid gap-3 sm:grid-cols-5">
                  <Field label="Name" htmlFor={`${s.key}-label`} className="sm:col-span-2">
                    <input id={`${s.key}-label`} value={s.label} onChange={(e) => updateSession(s.key, { label: e.target.value })} className={inputClass} />
                  </Field>
                  {s.isCustom ? (
                    <p className="self-end pb-3 text-sm text-slate-600 sm:col-span-3">Volunteer enters their own start and end time.</p>
                  ) : (
                    <>
                      <Field label="Start" htmlFor={`${s.key}-st`}>
                        <input id={`${s.key}-st`} type="time" value={s.startTime ?? ""} onChange={(e) => updateSession(s.key, { startTime: e.target.value || null })} className={inputClass} />
                      </Field>
                      <Field label="End" htmlFor={`${s.key}-et`}>
                        <input id={`${s.key}-et`} type="time" value={s.endTime ?? ""} onChange={(e) => updateSession(s.key, { endTime: e.target.value || null })} className={inputClass} />
                      </Field>
                      <Field label="Counts as" htmlFor={`${s.key}-dv`}>
                        <select
                          id={`${s.key}-dv`}
                          value={String(s.dayValue ?? 1)}
                          onChange={(e) => updateSession(s.key, { dayValue: Number(e.target.value) as 0.5 | 1 })}
                          className={inputClass}
                        >
                          <option value="0.5">½ day</option>
                          <option value="1">1 day</option>
                        </select>
                      </Field>
                    </>
                  )}
                </div>
                <div className="mt-1 text-right">
                  <SmallButton tone="danger" onClick={() => setSessions((rows) => rows.filter((r) => r.key !== s.key))} label={`Remove session ${s.label}`}>
                    Remove
                  </SmallButton>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <SmallButton
              onClick={() =>
                setSessions((rows) => [...rows, { key: newKey(), label: "", isCustom: false, startTime: "09:00", endTime: "12:00", dayValue: 0.5 }])
              }
            >
              + Add fixed session
            </SmallButton>
            {!sessions.some((s) => s.isCustom) && (
              <SmallButton
                onClick={() =>
                  setSessions((rows) => [...rows, { key: newKey(), label: "Custom", isCustom: true, startTime: null, endTime: null, dayValue: null }])
                }
              >
                + Add Custom option
              </SmallButton>
            )}
          </div>
        </Section>

        {/* ---------------- Coordinators ---------------- */}
        <Section title="Student coordinators for this event" description="They can verify, reject and edit this event's submissions.">
          {coordinators.length === 0 ? (
            <p className="text-sm text-slate-600">
              No coordinator accounts yet. Add them on the <strong>Staff</strong> page first.
            </p>
          ) : (
            <ul className="grid gap-1 sm:grid-cols-2">
              {coordinators.map((c) => (
                <li key={c.id}>
                  <label className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-ice-50">
                    <input
                      type="checkbox"
                      name="coordinatorIds"
                      value={c.id}
                      defaultChecked={assignedCoordinatorIds.includes(c.id)}
                      className="size-5"
                    />
                    <span>
                      <span className="font-medium text-navy-900">{c.fullName || c.email}</span>
                      {c.title && <span className="block text-xs text-slate-500">{c.title}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="sticky bottom-0 -mx-4 space-y-3 border-t border-navy-100 bg-white/95 px-4 py-4 backdrop-blur">
          <FormMessage result={result} />
          <SubmitButton pending={pending} className="w-full sm:w-auto">{event ? "Save changes" : "Create event"}</SubmitButton>
        </div>
      </form>

      {event && <DeleteEventForm id={event.id} name={event.name} />}
    </div>
  );
}

/** A titled box for one part of the form. */
function Section({
  title,
  description,
  error,
  children,
}: {
  title: string;
  description?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-4 rounded-2xl border border-navy-100 bg-white p-4 sm:p-6">
      <legend className="px-1 text-lg font-bold text-navy-900">{title}</legend>
      {description && <p className="-mt-2 text-sm text-slate-600">{description}</p>}
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {children}
    </fieldset>
  );
}

/** "Danger zone": delete the event (only works if nobody has submitted yet). */
function DeleteEventForm({ id, name }: { id: string; name: string }) {
  const { result, pending, onSubmit } = useActionForm(deleteEvent);
  return (
    <form
      onSubmit={(e) => {
        if (confirm(`Delete “${name}”? This cannot be undone.`)) onSubmit(e);
        else e.preventDefault();
      }}
      className="space-y-3 rounded-2xl border border-red-200 bg-red-50/40 p-4 sm:p-6"
    >
      <h2 className="font-bold text-red-800">Delete event</h2>
      <p className="text-sm text-slate-700">
        Only possible before anyone has submitted attendance. For finished events, set the status to Closed instead.
      </p>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="name" value={name} />
      <FormMessage result={result} />
      <SubmitButton pending={pending} variant="danger" pendingText="Deleting…">
        Delete event
      </SubmitButton>
    </form>
  );
}
