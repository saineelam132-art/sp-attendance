import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";
import { SubmissionStatusBadge } from "@/components/StatusBadge";
import { inputClass } from "@/components/ui/form";
import { formatDays, shortDate, yearLabel } from "@/lib/attendance";
import { getEventById } from "@/lib/events";
import { formatDateTime, formatTime } from "@/lib/format";
import { getCurrentPersonalLetter, type IssuedLetter } from "@/lib/letters/issued";
import { allowRequest } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { findSubmissionForVolunteer } from "@/lib/submissions-db";
import type { Submission } from "@/lib/submissions";

export const metadata: Metadata = { title: "Check status" };

/**
 * CHECK STATUS — volunteers type their roll number + reference number.
 * The link in the confirmation email fills both in automatically.
 * This is a plain web form (no JavaScript needed), so it works on any phone.
 */
export default async function CheckStatusPage(props: PageProps<"/check-status">) {
  const { roll, ref } = await props.searchParams;
  const rollNo = typeof roll === "string" ? roll : "";
  const referenceNo = typeof ref === "string" ? ref : "";
  const searched = Boolean(rollNo && referenceNo);

  // Up to 200 look-ups an hour per internet address — plenty for people, far too few to guess reference numbers.
  const limited = searched && isSupabaseConfigured && !(await allowRequest("status", 200, 3600));
  const submission = searched && isSupabaseConfigured && !limited ? await findSubmissionForVolunteer(rollNo, referenceNo) : null;
  const event = submission ? await getEventById(submission.eventId) : null;
  const letter = submission?.status === "letter_issued" ? await getCurrentPersonalLetter(submission.id) : null;

  return (
    <Container className="py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Check your status</h1>
          <p className="mt-2 text-slate-600">Enter your roll number and the reference number from your confirmation (e.g. ISH26-7KQ3PX).</p>
        </div>

        <form method="get" className="grid gap-3 rounded-2xl border border-navy-100 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-navy-900">Roll number</span>
            <input name="roll" defaultValue={rollNo} required autoCapitalize="characters" className={`${inputClass} uppercase`} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-navy-900">Reference number</span>
            <input name="ref" defaultValue={referenceNo} required autoCapitalize="characters" placeholder="ISH26-…" className={`${inputClass} uppercase`} />
          </label>
          <button className="min-h-11 rounded-full bg-flame-400 px-6 font-semibold text-navy-950 hover:bg-flame-300">Check</button>
        </form>

        {searched && !isSupabaseConfigured && (
          <p className="rounded-xl bg-flame-50 p-4 text-flame-800">Demo mode: the database isn&apos;t connected, so there is nothing to look up yet.</p>
        )}
        {limited && (
          <p role="alert" className="rounded-xl bg-flame-50 p-4 text-flame-800">
            Too many look-ups from your network. Please wait a few minutes and try again.
          </p>
        )}
        {searched && isSupabaseConfigured && !limited && !submission && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
            We couldn&apos;t find a submission with that roll number and reference number. Please check both and try again.
          </p>
        )}
        {submission && event && <StatusCard s={submission} eventName={event.name} eventClosed={event.status === "closed"} letter={letter} />}
      </div>
    </Container>
  );
}

const STEPS = [
  { key: "submitted", label: "Submitted" },
  { key: "verified", label: "Verified by coordinator" },
  { key: "approved", label: "Approved" },
  { key: "letter_issued", label: "Letter issued" },
];
const STEP_INDEX: Record<string, number> = { pending: 0, rejected: 0, verified: 1, approved: 2, letter_issued: 3 };

function StatusCard({ s, eventName, eventClosed, letter }: { s: Submission; eventName: string; eventClosed: boolean; letter: IssuedLetter | null }) {
  const reached = STEP_INDEX[s.status];
  const canEdit = (s.status === "pending" || s.status === "rejected") && !eventClosed;
  const editHref = `/check-status/edit?roll=${encodeURIComponent(s.rollNo)}&ref=${encodeURIComponent(s.referenceNo)}`;

  return (
    <section aria-label="Your submission" className="space-y-5 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">{eventName}</p>
          <h2 className="text-xl font-bold text-navy-900">{s.fullName}</h2>
          <p className="text-sm text-slate-600">
            {s.rollNo} · {yearLabel(s.year)}, {s.branchCode} {s.section} · {s.teamName}
          </p>
        </div>
        <SubmissionStatusBadge status={s.status} />
      </div>

      {s.status === "rejected" ? (
        <div role="alert" className="rounded-xl bg-flame-50 p-4">
          <p className="font-bold text-flame-800">Your submission needs a correction</p>
          <p className="mt-1 text-navy-900">Reason: {s.rejectionReason}</p>
          {canEdit && <p className="mt-2 text-sm text-slate-700">Fix it below and resubmit — it will go back to the coordinator.</p>}
        </div>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-4">
          {STEPS.map((step, i) => (
            <li
              key={step.key}
              aria-current={i === reached ? "step" : undefined}
              className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                i < reached ? "bg-ice-100 text-ice-800" : i === reached ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              {i <= reached ? "✓ " : ""}
              {step.label}
            </li>
          ))}
        </ol>
      )}

      <div>
        <h3 className="text-sm font-bold text-navy-900 uppercase">Days</h3>
        <ul className="mt-2 divide-y divide-navy-100 rounded-xl border border-navy-100 text-sm">
          {s.days.map((d) => (
            <li key={d.id} className="flex justify-between gap-3 px-3 py-2">
              <span>
                {shortDate(d.date)} · {d.sessionLabel} ({formatTime(d.startTime)} – {formatTime(d.endTime)})
              </span>
              <span className="font-semibold">{formatDays(d.dayValue)}</span>
            </li>
          ))}
          <li className="flex justify-between px-3 py-2 font-bold">
            <span>Total</span>
            <span>{formatDays(s.totalDays)}</span>
          </li>
        </ul>
      </div>

      <p className="text-xs text-slate-500">
        Ref {s.referenceNo} · Last updated {formatDateTime(s.updatedAt)}
        {s.verifiedByName && ` · Verified by ${s.verifiedByName}`}
      </p>

      {canEdit && (
        <Link href={editHref} className="inline-flex min-h-11 items-center rounded-full bg-flame-400 px-5 font-semibold text-navy-950 hover:bg-flame-300">
          {s.status === "rejected" ? "Fix and resubmit" : "Edit my submission"}
        </Link>
      )}
      {letter && (
        <div className="rounded-xl border-2 border-green-300 bg-green-50 p-4">
          <p className="font-bold text-green-900">🎉 Your On-Duty letter is ready</p>
          <p className="mt-1 text-sm text-slate-700">
            Print it and give it to your Faculty Advisor. They can scan the QR code to check it. Letter no. {letter.referenceNo}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`/letters/${letter.referenceNo}/pdf?roll=${encodeURIComponent(s.rollNo)}&sref=${encodeURIComponent(s.referenceNo)}`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center rounded-full bg-navy-900 px-5 font-semibold text-white hover:bg-navy-800"
            >
              Download PDF
            </a>
            <a
              href={`/letters/${letter.referenceNo}/docx?roll=${encodeURIComponent(s.rollNo)}&sref=${encodeURIComponent(s.referenceNo)}`}
              className="inline-flex min-h-11 items-center rounded-full border-2 border-navy-900 px-5 font-semibold text-navy-900 hover:bg-white"
            >
              Word file
            </a>
          </div>
        </div>
      )}
      {(s.status === "verified" || s.status === "approved") && (
        <p className="text-sm text-slate-600">
          {s.status === "verified"
            ? "A coordinator has checked your details. Waiting for final approval by the chapter admins."
            : "Approved! Your On-Duty letter will appear here once it is issued."}{" "}
          Need a change? Contact your event coordinator.
        </p>
      )}
    </section>
  );
}
