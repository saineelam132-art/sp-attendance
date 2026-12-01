"use client";

import { useState } from "react";
import { Field, FormMessage, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import { ROLE_LABELS, type StaffProfile } from "@/lib/types";
import { createStaff, removeStaff, resetStaffPassword, updateStaff } from "./actions";

const ROLES = Object.entries(ROLE_LABELS) as [keyof typeof ROLE_LABELS, string][];

/** Form to add a new staff login. */
export function AddStaffForm() {
  const { result, pending, onSubmit } = useActionForm(createStaff);
  const e = result.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-navy-100 bg-white p-4 sm:grid-cols-2 sm:p-6">
      <Field label="Full name" htmlFor="new-fullName" error={e.fullName} required>
        <input id="new-fullName" name="fullName" className={inputClass} required />
      </Field>
      <Field label="Email" htmlFor="new-email" error={e.email} required>
        <input id="new-email" name="email" type="email" className={inputClass} required />
      </Field>
      <Field label="Role" htmlFor="new-role" required>
        <select id="new-role" name="role" defaultValue="coordinator" className={inputClass}>
          {ROLES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Title (printed on letters)" htmlFor="new-title" hint="e.g. Joint Digital Media Coordinator">
        <input id="new-title" name="title" className={inputClass} />
      </Field>
      <Field
        label="Temporary password"
        htmlFor="new-password"
        error={e.password}
        hint="At least 8 characters. Share it privately; they can change it after signing in."
        required
        className="sm:col-span-2"
      >
        <input id="new-password" name="password" type="text" autoComplete="off" minLength={8} className={inputClass} required />
      </Field>
      <div className="space-y-3 sm:col-span-2">
        <FormMessage result={result} />
        <SubmitButton pending={pending} pendingText="Adding…">
          Add staff member
        </SubmitButton>
      </div>
    </form>
  );
}

/** One staff member: edit role/title, reset password, remove. */
export function StaffRow({ person, isMe }: { person: StaffProfile; isMe: boolean }) {
  const update = useActionForm(updateStaff);
  const reset = useActionForm(resetStaffPassword);
  const remove = useActionForm(removeStaff);
  const [showReset, setShowReset] = useState(false);
  const id = person.id;

  return (
    <li className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
      <p className="text-sm text-slate-600">
        {person.email} {isMe && <span className="font-semibold text-navy-900">(you)</span>}
        {!person.role && <span className="ml-2 rounded-full bg-flame-100 px-2 text-xs font-semibold text-flame-800">No role yet</span>}
      </p>

      <form onSubmit={update.onSubmit} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <input type="hidden" name="id" value={id} />
        <Field label="Name" htmlFor={`${id}-name`}>
          <input id={`${id}-name`} name="fullName" defaultValue={person.fullName} className={inputClass} />
        </Field>
        <Field label="Role" htmlFor={`${id}-role`}>
          <select id={`${id}-role`} name="role" defaultValue={person.role ?? "coordinator"} disabled={isMe} className={inputClass}>
            {ROLES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {/* disabled fields aren't sent, so send our own role */}
          {isMe && <input type="hidden" name="role" value={person.role ?? "admin"} />}
        </Field>
        <Field label="Title" htmlFor={`${id}-title`}>
          <input id={`${id}-title`} name="title" defaultValue={person.title} className={inputClass} />
        </Field>
        <div className="flex items-end gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={person.isActive} disabled={isMe} className="size-5" />
            Active
          </label>
          {isMe && <input type="hidden" name="isActive" value="on" />}
          <SubmitButton pending={update.pending} variant="secondary">
            Save
          </SubmitButton>
        </div>
      </form>
      <FormMessage result={update.result} />

      {/* Password reset and remove */}
      <div className="flex flex-wrap items-start gap-2 border-t border-navy-100 pt-3">
        {!showReset ? (
          <button type="button" onClick={() => setShowReset(true)} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-ice-800 hover:bg-ice-50">
            Set new password
          </button>
        ) : (
          <form onSubmit={reset.onSubmit} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="name" value={person.fullName || person.email} />
            <Field label="New password" htmlFor={`${id}-pw`}>
              <input id={`${id}-pw`} name="password" type="text" autoComplete="off" minLength={8} className={inputClass} required />
            </Field>
            <SubmitButton pending={reset.pending} variant="secondary">
              Set password
            </SubmitButton>
          </form>
        )}
        {!isMe && (
          <form
            onSubmit={(e) => {
              if (confirm(`Remove ${person.fullName || person.email}? They will no longer be able to sign in.`)) remove.onSubmit(e);
              else e.preventDefault();
            }}
            className="ml-auto"
          >
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="name" value={person.fullName || person.email} />
            <SubmitButton pending={remove.pending} variant="danger" pendingText="Removing…">
              Remove
            </SubmitButton>
          </form>
        )}
      </div>
      <FormMessage result={reset.result} />
      <FormMessage result={remove.result} />
    </li>
  );
}
