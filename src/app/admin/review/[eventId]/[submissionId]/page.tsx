import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmissionStatusBadge } from "@/components/StatusBadge";
import { requireStaff } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { getFormReferenceData } from "@/lib/reference-data";
import { daysToFormRows } from "@/lib/submissions";
import { getSubmissionForStaff } from "@/lib/submissions-db";
import { StaffEditForm } from "./StaffEditForm";

export const metadata: Metadata = { title: "Edit submission" };

/** STAFF: edit one volunteer submission. */
export default async function EditSubmissionPage(props: PageProps<"/admin/review/[eventId]/[submissionId]">) {
  const staff = await requireStaff();
  const { eventId, submissionId } = await props.params;
  const { saved } = await props.searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) notFound();

  const submission = await getSubmissionForStaff(submissionId); // null if they may not see it
  if (!submission || submission.eventId !== eventId) notFound();
  const event = await getEventById(eventId);
  if (!event) notFound();
  const { branches, sections } = await getFormReferenceData();

  const locked = (submission.status === "approved" || submission.status === "letter_issued") && staff.role !== "admin";
  const readOnly = staff.role === "faculty" || locked;

  return (
    <div className="space-y-6">
      <Link href={`/admin/review/${eventId}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← Back to review
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-navy-900">Edit: {submission.fullName}</h1>
        <SubmissionStatusBadge status={submission.status} />
      </div>
      <p className="text-sm text-slate-600">
        Ref {submission.referenceNo} · {event.name}. Editing does not change the status.
      </p>
      {saved && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Saved.
        </p>
      )}
      {readOnly ? (
        <p className="rounded-lg bg-flame-50 p-4 text-sm text-flame-800">
          {locked ? "This submission is already approved. Only an admin can change it." : "Faculty accounts are read-only."}
        </p>
      ) : (
        <StaffEditForm
          key={submission.updatedAt} // start fresh after each save
          submission={submission}
          initialDays={daysToFormRows(submission.days, event.sessions)}
          event={event}
          branches={branches}
          sections={sections}
        />
      )}
    </div>
  );
}
