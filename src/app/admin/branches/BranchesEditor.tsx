"use client";

import { useState } from "react";
import { Field, FormMessage, SmallButton, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import type { Branch } from "@/lib/types";
import { saveBranches } from "./actions";

type Row = { key: string; id?: string; code: string; name: string; hodName: string; isActive: boolean };
let n = 0;

/** Table of branches. Branches can't be deleted (old letters use them) — untick "Active" to hide one. */
export function BranchesEditor({ branches }: { branches: Branch[] }) {
  const { result, pending, onSubmit } = useActionForm(saveBranches);
  const [rows, setRows] = useState<Row[]>(() => branches.map((b) => ({ key: `b${++n}`, ...b })));
  const update = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="branches" value={JSON.stringify(rows.map(({ key: _k, ...r }) => r))} />
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.key} className="grid gap-3 rounded-xl border border-navy-100 p-3 sm:grid-cols-[7rem_1fr_1fr_auto]">
            <Field label="Code" htmlFor={`${r.key}-code`}>
              <input id={`${r.key}-code`} value={r.code} onChange={(e) => update(r.key, { code: e.target.value.toUpperCase() })} className={inputClass} />
            </Field>
            <Field label="Full name" htmlFor={`${r.key}-name`}>
              <input id={`${r.key}-name`} value={r.name} onChange={(e) => update(r.key, { name: e.target.value })} className={inputClass} />
            </Field>
            <Field label="HOD name" htmlFor={`${r.key}-hod`}>
              <input id={`${r.key}-hod`} value={r.hodName} placeholder="Dr. …" onChange={(e) => update(r.key, { hodName: e.target.value })} className={inputClass} />
            </Field>
            <div className="flex items-end gap-2">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={r.isActive} onChange={(e) => update(r.key, { isActive: e.target.checked })} className="size-5" />
                Active
              </label>
              {!r.id && (
                <SmallButton tone="danger" onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}>
                  Remove
                </SmallButton>
              )}
            </div>
          </li>
        ))}
      </ul>
      <SmallButton onClick={() => setRows((all) => [...all, { key: `b${++n}`, code: "", name: "", hodName: "", isActive: true }])}>
        + Add branch
      </SmallButton>
      <FormMessage result={result} />
      <SubmitButton pending={pending}>Save branches</SubmitButton>
    </form>
  );
}
