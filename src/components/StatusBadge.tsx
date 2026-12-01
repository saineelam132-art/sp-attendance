import type { EventStatus } from "@/lib/types";

/**
 * Coloured "pill" labels.
 *
 * Submission status colours (from the design brief):
 *   Pending = grey, Verified = sky blue, Approved = navy,
 *   Letter issued = navy outline, Rejected = orange/red.
 */

export type SubmissionStatus = "pending" | "verified" | "approved" | "letter_issued" | "rejected";

const SUBMISSION_STYLES: Record<SubmissionStatus, { label: string; className: string }> = {
  pending: { label: "Pending verification", className: "bg-slate-100 text-slate-700" },
  verified: { label: "Verified", className: "bg-ice-100 text-ice-800" },
  approved: { label: "Approved", className: "bg-navy-900 text-white" },
  letter_issued: { label: "Letter issued", className: "border border-navy-900 bg-white text-navy-900" },
  rejected: { label: "Rejected", className: "bg-flame-100 text-flame-800" },
};

const EVENT_STYLES: Record<EventStatus, { label: string; className: string }> = {
  upcoming: { label: "Upcoming", className: "bg-ice-100 text-ice-800" },
  ongoing: { label: "Ongoing", className: "bg-flame-100 text-flame-800" },
  completed: { label: "Completed", className: "bg-navy-100 text-navy-900" },
  closed: { label: "Closed", className: "bg-slate-100 text-slate-700" },
};

function Pill({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>
      {label}
    </span>
  );
}

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  return <Pill {...SUBMISSION_STYLES[status]} />;
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  return <Pill {...EVENT_STYLES[status]} />;
}
