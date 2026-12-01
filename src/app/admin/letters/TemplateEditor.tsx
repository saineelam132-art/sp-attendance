"use client";

/**
 * TEMPLATE EDITOR — change the wording of a letter and see it live.
 * The preview uses made-up sample data so you can see every placeholder.
 */
import { useState } from "react";
import { LetterView } from "@/components/letters/LetterView";
import { Field, FormMessage, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import { buildPersonalLetter, buildSectionLetter, buildTeamLetter, type Signers } from "@/lib/letters/build";
import { PLACEHOLDERS, unknownPlaceholders } from "@/lib/letters/templates";
import type { LetterKind, LetterTemplate } from "@/lib/letters/types";
import { resetTemplate, saveTemplate } from "./actions";

const SAMPLE_DAYS = [
  { date: "2026-10-29", sessionLabel: "Afternoon", startTime: "12:00", endTime: "15:30", dayValue: 0.5 },
  { date: "2026-10-30", sessionLabel: "Full Day", startTime: "09:00", endTime: "15:30", dayValue: 1 },
];
const SAMPLE_VOLUNTEERS = [
  { fullName: "A. Sample Student", rollNo: "323103210001", year: 2, branchCode: "MECH", section: "1", teamName: "Social Media / Digital Media Team", days: SAMPLE_DAYS },
  { fullName: "B. Example Volunteer", rollNo: "323103210002", year: 2, branchCode: "MECH", section: "1", teamName: "Social Media / Digital Media Team", days: SAMPLE_DAYS.slice(1) },
];

export function TemplateEditor({
  template,
  isOverride,
  eventId,
  eventName,
  signers,
  today,
}: {
  template: LetterTemplate;
  /** true if this event already has its own wording */
  isOverride: boolean;
  eventId: string;
  eventName: string;
  signers: Signers;
  today: string;
}) {
  const save = useActionForm(saveTemplate);
  const reset = useActionForm(resetTemplate);
  const [t, setT] = useState(template);
  const set = (key: keyof LetterTemplate) => (e: { target: { value: string } }) => setT((old) => ({ ...old, [key]: e.target.value }));
  const kind: LetterKind = t.kind;
  const errors = save.result.fieldErrors ?? {};

  const unknown = unknownPlaceholders(`${t.salutation} ${t.subject} ${t.body} ${t.closing}`, kind);

  const doc =
    kind === "personal"
      ? buildPersonalLetter(
          {
            fullName: "A. Sample Student",
            rollNo: "323103210001",
            branchCode: "MECH",
            branchName: "Mechanical Engineering",
            year: 2,
            semester: 1,
            section: "1",
            teamName: "Social Media / Digital Media Team",
            eventName,
            facultyAdvisorName: "Dr. Section Advisor",
            hodName: "Dr. Branch HOD",
            days: SAMPLE_DAYS,
            issueDate: today,
            referenceNo: "LTR26-SAMPLE",
            verifiedByName: "C. Coordinator",
          },
          t,
          signers,
        )
      : kind === "team"
        ? buildTeamLetter(
            {
              teamName: "Social Media / Digital Media Team",
              coordinatorName: "P. S. Kedar",
              coordinatorTitle: "Joint Digital Media Coordinator",
              eventName,
              facultyAdvisorName: signers.facultyAdvisor.name,
              facultyAdvisorTitle: signers.facultyAdvisor.title,
              ccHodName: "Dr. Branch HOD",
              ccBranchName: "Mechanical Engineering",
              volunteers: SAMPLE_VOLUNTEERS,
              issueDate: today,
              referenceNo: "LTR26-SAMPLE",
            },
            t,
            signers,
          )
        : buildSectionLetter(
            {
              branchCode: "MECH",
              branchName: "Mechanical Engineering",
              year: 2,
              section: "1",
              facultyAdvisorName: "Dr. Section Advisor",
              hodName: "Dr. Branch HOD",
              eventName,
              volunteers: SAMPLE_VOLUNTEERS,
              issueDate: today,
              referenceNo: "LTR26-SAMPLE",
            },
            t,
            signers,
          );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
      <div className="space-y-4">
        <form onSubmit={save.onSubmit} className="space-y-4 rounded-2xl border border-navy-100 bg-white p-4 sm:p-6">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="eventId" value={eventId} />
          <Field label="Salutation" htmlFor="salutation" error={errors.salutation}>
            <input id="salutation" name="salutation" value={t.salutation} onChange={set("salutation")} className={inputClass} />
          </Field>
          <Field label="Subject (printed in CAPITALS)" htmlFor="subject" error={errors.subject}>
            <input id="subject" name="subject" value={t.subject} onChange={set("subject")} className={inputClass} />
          </Field>
          <Field label="Main text" htmlFor="body" error={errors.body} hint="Leave an empty line between paragraphs. The table of dates comes after this text.">
            <textarea id="body" name="body" rows={9} value={t.body} onChange={set("body")} className={`${inputClass} font-mono text-sm`} />
          </Field>
          <Field label="Closing" htmlFor="closing" error={errors.closing} hint="The signer's name and title are added after this automatically.">
            <textarea id="closing" name="closing" rows={3} value={t.closing} onChange={set("closing")} className={`${inputClass} font-mono text-sm`} />
          </Field>
          <fieldset className="space-y-1">
            <legend className="text-sm font-semibold text-navy-900">Extra signature blocks (“Recommended by”)</legend>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="showPresident"
                checked={t.showPresident}
                onChange={(e) => setT((o) => ({ ...o, showPresident: e.target.checked }))}
                className="size-5"
                disabled={kind === "section"}
              />
              Chapter President {kind === "section" && "(already signs section letters)"}
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" name="showFacultyAdvisor" checked={t.showFacultyAdvisor} onChange={(e) => setT((o) => ({ ...o, showFacultyAdvisor: e.target.checked }))} className="size-5" />
              Chapter Faculty Advisor
            </label>
          </fieldset>
          {unknown.length > 0 && (
            <p role="alert" className="rounded-lg bg-flame-50 p-3 text-sm text-flame-800">
              Unknown placeholder{unknown.length > 1 ? "s" : ""}: {unknown.map((k) => `{{${k}}}`).join(", ")} — check the spelling against the list below.
            </p>
          )}
          <FormMessage result={save.result} />
          <SubmitButton pending={save.pending}>{eventId ? `Save wording for this event` : "Save default wording"}</SubmitButton>
        </form>

        {eventId && isOverride && (
          <form onSubmit={(e) => (confirm("Go back to the default wording for this event?") ? reset.onSubmit(e) : e.preventDefault())}>
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="eventId" value={eventId} />
            <FormMessage result={reset.result} />
            <SubmitButton pending={reset.pending} variant="danger" pendingText="Resetting…">
              Reset this event to the default wording
            </SubmitButton>
          </form>
        )}

        <div className="rounded-2xl bg-ice-50 p-4">
          <h2 className="font-bold text-navy-900">Placeholders you can use</h2>
          <p className="text-sm text-slate-600">Type them exactly, with double curly brackets.</p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {PLACEHOLDERS[kind].map((p) => (
              <li key={p.key}>
                <code className="rounded bg-white px-1 text-navy-900">{`{{${p.key}}}`}</code> <span className="text-slate-600">{p.meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-labelledby="tpl-preview" className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto" tabIndex={0}>
        <h2 id="tpl-preview" className="mb-2 text-lg font-bold text-navy-900">
          Live preview <span className="text-sm font-normal text-slate-600">(sample data)</span>
        </h2>
        <div className="rounded-2xl bg-slate-100 p-2 sm:p-4">
          <LetterView doc={doc} />
        </div>
      </section>
    </div>
  );
}
