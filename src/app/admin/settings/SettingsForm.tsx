"use client";

import { useState } from "react";
import { Field, FormMessage, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import type { AppSettings, Branch } from "@/lib/types";
import { saveSettings } from "./actions";

export function SettingsForm({ settings, branches }: { settings: AppSettings; branches: Branch[] }) {
  const { result, pending, onSubmit } = useActionForm(saveSettings);
  const e = result.fieldErrors ?? {};

  // Live tester for the roll number pattern.
  const [pattern, setPattern] = useState(settings.rollNoPattern);
  const [sample, setSample] = useState("");
  let verdict = "";
  if (sample) {
    try {
      verdict = new RegExp(pattern).test(sample.trim().toUpperCase()) ? "✅ Accepted" : "❌ Would be rejected";
    } catch {
      verdict = "⚠️ The pattern has a mistake";
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <fieldset className="grid gap-4 rounded-2xl border border-navy-100 bg-white p-4 sm:grid-cols-2 sm:p-6">
        <legend className="px-1 text-lg font-bold text-navy-900">Team letters</legend>
        <Field label="Chapter Faculty Advisor (letters go TO)" htmlFor="chapterFacultyAdvisorName" error={e.chapterFacultyAdvisorName} required>
          <input id="chapterFacultyAdvisorName" name="chapterFacultyAdvisorName" defaultValue={settings.chapterFacultyAdvisorName} className={inputClass} />
        </Field>
        <Field label="Their title" htmlFor="chapterFacultyAdvisorTitle" error={e.chapterFacultyAdvisorTitle} required>
          <input id="chapterFacultyAdvisorTitle" name="chapterFacultyAdvisorTitle" defaultValue={settings.chapterFacultyAdvisorTitle} className={inputClass} />
        </Field>
        <Field label="CC team letters to the HOD of" htmlFor="teamLetterCcBranchId" hint="The HOD name comes from the Branches page.">
          <select id="teamLetterCcBranchId" name="teamLetterCcBranchId" defaultValue={settings.teamLetterCcBranchId ?? ""} className={inputClass}>
            <option value="">— nobody —</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-2xl border border-navy-100 bg-white p-4 sm:grid-cols-2 sm:p-6">
        <legend className="px-1 text-lg font-bold text-navy-900">Roll number check</legend>
        <Field
          label="Pattern (regular expression)"
          htmlFor="rollNoPattern"
          error={e.rollNoPattern}
          hint="Default ^[A-Z0-9]{10,12}$ means 10–12 capital letters or digits. Ask a CS friend if you need a new rule."
          className="sm:col-span-2"
        >
          <input
            id="rollNoPattern"
            name="rollNoPattern"
            value={pattern}
            onChange={(ev) => setPattern(ev.target.value)}
            className={`${inputClass} font-mono`}
          />
        </Field>
        <Field label="Try a roll number" htmlFor="rollTest" hint={verdict || "Type a real roll number to test the pattern."}>
          <input id="rollTest" value={sample} onChange={(ev) => setSample(ev.target.value)} className={inputClass} />
        </Field>
        <Field label="Hint shown to volunteers" htmlFor="rollNoHint">
          <input id="rollNoHint" name="rollNoHint" defaultValue={settings.rollNoHint} className={inputClass} />
        </Field>
      </fieldset>

      <div className="space-y-3">
        <FormMessage result={result} />
        <SubmitButton pending={pending}>Save settings</SubmitButton>
      </div>
    </form>
  );
}
