"use client";

import { Field, FormMessage, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import { changePassword } from "./actions";

export function PasswordForm() {
  const { result, pending, onSubmit } = useActionForm(changePassword);
  const e = result.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4 rounded-2xl border border-navy-100 bg-white p-4 sm:p-6">
      <Field label="New password" htmlFor="password" error={e.password} hint="At least 8 characters." required>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} className={inputClass} required />
      </Field>
      <Field label="Type it again" htmlFor="confirm" error={e.confirm} required>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" className={inputClass} required />
      </Field>
      <FormMessage result={result} />
      <SubmitButton pending={pending}>Change password</SubmitButton>
    </form>
  );
}
