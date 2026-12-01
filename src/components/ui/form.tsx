"use client";

/**
 * FORM BUILDING BLOCKS used by every form on the site, so they all look
 * and behave the same: big tap targets, clear labels, errors under fields.
 */
import { Children, cloneElement, isValidElement, startTransition, useActionState, type FormEvent, type ReactElement } from "react";
import { initialResult, type ActionResult } from "@/lib/action-result";

/**
 * Connects a form to a server action.
 *
 *   const { result, pending, onSubmit } = useActionForm(saveEvent);
 *   <form onSubmit={onSubmit}> … <SubmitButton pending={pending}>Save</SubmitButton>
 *
 * Why not just <form action={…}>? React 19 then CLEARS every field after
 * submitting — even when we only want to say "please fix this field".
 * This version keeps what the user typed.
 */
export function useActionForm(action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>) {
  const [result, dispatch, pending] = useActionState(action, initialResult);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return { result, pending, onSubmit };
}

/** Shared look for text boxes, dropdowns and text areas. */
export const inputClass =
  "block w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-navy-950 " +
  "placeholder:text-slate-400 focus:border-ice-500 focus:outline-none focus:ring-2 focus:ring-ice-200 " +
  "aria-[invalid=true]:border-red-600 disabled:bg-slate-100";

/** A label + the input (children) + optional hint and error text. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  // Screen readers read the hint or error out when the box is focused ("aria-describedby").
  const describedBy = error ? `${htmlFor}-error` : hint ? `${htmlFor}-hint` : undefined;
  const only = Children.count(children) === 1 ? Children.only(children) : null;
  const input =
    only && isValidElement(only) && describedBy
      ? cloneElement(only as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": describedBy })
      : children;
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold text-navy-900">
        {label}
        {required && <span className="text-red-700"> *</span>}
      </label>
      {input}
      {hint && !error && (
        <p id={`${htmlFor}-hint`} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** The save button. Shows "Saving…" and disables itself while the form is sending. */
export function SubmitButton({
  children,
  pending,
  pendingText = "Saving…",
  variant = "primary",
  className = "",
}: {
  children: React.ReactNode;
  pending: boolean;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}) {
  const styles = {
    primary: "bg-flame-400 text-navy-950 hover:bg-flame-300",
    secondary: "border-2 border-navy-900 text-navy-900 hover:bg-navy-50",
    danger: "border-2 border-red-700 text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2 font-semibold transition-colors disabled:opacity-60 ${styles} ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

/** Green/red message box after a form is submitted. Screen readers announce it. */
export function FormMessage({ result }: { result: ActionResult }) {
  if (!result.message) return <div aria-live="polite" />;
  return (
    <div
      aria-live="polite"
      role={result.ok ? "status" : "alert"}
      className={`rounded-lg px-4 py-3 text-sm font-medium ${
        result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
      }`}
    >
      {result.message}
    </div>
  );
}

/** A small, secondary-looking button for "Add row" / "Remove" actions inside forms. */
export function SmallButton({
  onClick,
  children,
  tone = "default",
  label,
}: {
  onClick: () => void;
  children: React.ReactNode;
  tone?: "default" | "danger";
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-semibold ${
        tone === "danger" ? "text-red-700 hover:bg-red-50" : "text-ice-800 hover:bg-ice-50"
      }`}
    >
      {children}
    </button>
  );
}
