"use client";

import { useState } from "react";
import { Field, FormMessage, SmallButton, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import type { Branch, ClassSection } from "@/lib/types";
import { saveSections } from "./actions";

type Row = { key: string; id?: string; year: number; section: string; facultyAdvisorName: string };
let n = 0;
const YEAR_LABELS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

/** Year + Section → Faculty Advisor, for one branch. These also fill the volunteer form's Section dropdown. */
export function SectionsEditor({ branch, sections }: { branch: Branch; sections: ClassSection[] }) {
  const { result, pending, onSubmit } = useActionForm(saveSections);
  const [rows, setRows] = useState<Row[]>(() =>
    [...sections]
      .sort((a, b) => a.year - b.year || a.section.localeCompare(b.section, "en", { numeric: true }))
      .map((s) => ({ key: `s${++n}`, ...s })),
  );
  const update = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="branchId" value={branch.id} />
      <input type="hidden" name="branchCode" value={branch.code} />
      <input type="hidden" name="sections" value={JSON.stringify(rows.map(({ key: _k, ...r }) => r))} />
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.key} className="grid grid-cols-2 gap-3 rounded-xl border border-navy-100 p-3 sm:grid-cols-[9rem_7rem_1fr_auto]">
            <Field label="Year" htmlFor={`${r.key}-y`}>
              <select id={`${r.key}-y`} value={r.year} onChange={(e) => update(r.key, { year: Number(e.target.value) })} className={inputClass}>
                {YEAR_LABELS.map((label, i) => (
                  <option key={label} value={i + 1}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Section" htmlFor={`${r.key}-s`}>
              <input id={`${r.key}-s`} value={r.section} onChange={(e) => update(r.key, { section: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Faculty Advisor" htmlFor={`${r.key}-fa`} className="col-span-2 sm:col-span-1">
              <input
                id={`${r.key}-fa`}
                value={r.facultyAdvisorName}
                placeholder="Dr. / Mr. / Ms. …"
                onChange={(e) => update(r.key, { facultyAdvisorName: e.target.value })}
                className={inputClass}
              />
            </Field>
            <div className="col-span-2 flex items-end justify-end sm:col-span-1">
              <SmallButton tone="danger" onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} label={`Remove year ${r.year} section ${r.section}`}>
                Remove
              </SmallButton>
            </div>
          </li>
        ))}
      </ul>
      <SmallButton onClick={() => setRows((all) => [...all, { key: `s${++n}`, year: 2, section: "", facultyAdvisorName: "" }])}>
        + Add section
      </SmallButton>
      <FormMessage result={result} />
      <SubmitButton pending={pending}>Save {branch.code} sections</SubmitButton>
    </form>
  );
}
