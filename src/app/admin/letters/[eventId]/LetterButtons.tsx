"use client";

/**
 * Buttons on the Letters page. They all call the same server action;
 * one shared message box shows what happened.
 */
import { createContext, startTransition, useActionState, useContext } from "react";
import { FormMessage, SubmitButton, useActionForm } from "@/components/ui/form";
import { initialResult } from "@/lib/action-result";
import { issueLetters, uploadTeamSignature } from "./actions";

type Run = (what: string, target: string) => void;
const IssueContext = createContext<{ run: Run; pending: boolean } | null>(null);

/** Wrap the page in this so every IssueButton shares one message box. */
export function IssueProvider({ eventId, children }: { eventId: string; children: React.ReactNode }) {
  const [result, dispatch, pending] = useActionState(issueLetters, initialResult);
  const run: Run = (what, target) => {
    const fd = new FormData();
    fd.set("eventId", eventId);
    fd.set("what", what);
    fd.set("target", target);
    startTransition(() => dispatch(fd));
  };
  return (
    <IssueContext.Provider value={{ run, pending }}>
      <div className="sticky top-16 z-20 empty:hidden">
        <FormMessage result={result} />
      </div>
      {pending && (
        <p role="status" className="rounded-lg bg-ice-50 p-3 text-sm text-ice-800">
          Making letters… this can take a few seconds.
        </p>
      )}
      {children}
    </IssueContext.Provider>
  );
}

export function IssueButton({
  what,
  target,
  children,
  tone = "primary",
  confirmText,
}: {
  what: string;
  target: string;
  children: React.ReactNode;
  tone?: "primary" | "plain";
  confirmText?: string;
}) {
  const ctx = useContext(IssueContext)!;
  return (
    <button
      type="button"
      disabled={ctx.pending}
      onClick={() => {
        if (!confirmText || confirm(confirmText)) ctx.run(what, target);
      }}
      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold disabled:opacity-50 ${
        tone === "primary" ? "bg-flame-400 text-navy-950 hover:bg-flame-300" : "text-ice-800 hover:bg-ice-50"
      }`}
    >
      {children}
    </button>
  );
}

/** Small upload form for a team coordinator's signature (+ a separate Remove button). */
export function TeamSignatureForm({ eventId, teamId, hasSignature }: { eventId: string; teamId: string; hasSignature: boolean }) {
  const up = useActionForm(uploadTeamSignature);
  const rm = useActionForm(uploadTeamSignature);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <form onSubmit={up.onSubmit} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="eventId" value={eventId} />
        <input type="hidden" name="teamId" value={teamId} />
        <label className="flex items-center gap-2">
          <span className="text-slate-600">{hasSignature ? "Signature ✓ — replace:" : "Coordinator signature (optional):"}</span>
          <input name="signature" type="file" accept="image/png,image/jpeg" className="max-w-[210px] text-xs" />
        </label>
        <SubmitButton pending={up.pending} variant="secondary" className="!min-h-9 !px-3 text-xs">
          Upload
        </SubmitButton>
      </form>
      {hasSignature && (
        <form onSubmit={rm.onSubmit}>
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="teamId" value={teamId} />
          <input type="hidden" name="remove" value="1" />
          <SubmitButton pending={rm.pending} variant="danger" pendingText="Removing…" className="!min-h-9 !px-3 text-xs">
            Remove
          </SubmitButton>
        </form>
      )}
      <div className="w-full">
        <FormMessage result={up.result} />
        <FormMessage result={rm.result} />
      </div>
    </div>
  );
}
