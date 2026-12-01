"use client";

import { Field, FormMessage, SubmitButton, inputClass, useActionForm } from "@/components/ui/form";
import { signIn } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const { result, pending, onSubmit } = useActionForm(signIn);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="email" required>
        <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="Password" htmlFor="password" required>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      <FormMessage result={result} />
      <SubmitButton pending={pending} pendingText="Signing in…" className="w-full">
        Sign in
      </SubmitButton>
    </form>
  );
}
