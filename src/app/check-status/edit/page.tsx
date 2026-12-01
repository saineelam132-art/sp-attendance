import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";
import { getEventById } from "@/lib/events";
import { allowRequest } from "@/lib/rate-limit";
import { todayInIndia } from "@/lib/format";
import { getLetterTemplate, signersFromSettings } from "@/lib/letters/data";
import { getFormReferenceData } from "@/lib/reference-data";
import { daysToFormRows } from "@/lib/submissions";
import { findSubmissionForVolunteer } from "@/lib/submissions-db";
import { SubmitForm } from "../../events/[slug]/submit/SubmitForm";

export const metadata: Metadata = { title: "Edit my submission" };

/** VOLUNTEER: edit a Pending or Rejected submission (needs roll no + reference no). */
export default async function EditMySubmissionPage(props: PageProps<"/check-status/edit">) {
  const { roll, ref } = await props.searchParams;
  const rollNo = typeof roll === "string" ? roll : "";
  const referenceNo = typeof ref === "string" ? ref : "";
  const back = `/check-status?roll=${encodeURIComponent(rollNo)}&ref=${encodeURIComponent(referenceNo)}`;

  const allowed = await allowRequest("status", 200, 3600);
  const s = allowed ? await findSubmissionForVolunteer(rollNo, referenceNo) : null;
  const event = s ? await getEventById(s.eventId) : null;

  let problem = "";
  if (!allowed) problem = "Too many look-ups from your network. Please wait a few minutes and try again.";
  else if (!s || !event) problem = "We couldn't find your submission. Check your roll number and reference number.";
  else if (s.status !== "pending" && s.status !== "rejected") problem = "Your submission has already been verified, so it can't be changed here. Please contact the event coordinator.";
  else if (event.status === "closed") problem = "This event is closed, so submissions can't be changed.";

  if (problem || !s || !event) {
    return (
      <Container className="py-10">
        <p role="alert" className="mx-auto max-w-xl rounded-xl bg-flame-50 p-5 text-flame-800">
          {problem}{" "}
          <Link href={back} className="font-semibold underline">
            Back to status
          </Link>
        </p>
      </Container>
    );
  }

  const [{ branches, sections, settings }, template] = await Promise.all([getFormReferenceData(), getLetterTemplate("personal", event.id)]);

  return (
    <Container className="py-8">
      <Link href={back} className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← Back to status
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">Edit my submission</h1>
      <p className="mt-2 text-slate-600">
        {event.name} · Ref {s.referenceNo}
      </p>
      {s.status === "rejected" && s.rejectionReason && (
        <p role="alert" className="mt-4 rounded-xl bg-flame-50 p-4 text-flame-800">
          <strong>Coordinator&apos;s note:</strong> {s.rejectionReason}
        </p>
      )}
      <div className="mt-6">
        <SubmitForm
          event={event}
          branches={branches}
          sections={sections}
          settings={settings}
          today={todayInIndia()}
          template={template}
          signers={signersFromSettings(settings)}
          edit={{
            referenceNo: s.referenceNo,
            values: {
              fullName: s.fullName,
              rollNo: s.rollNo,
              branchId: s.branchId,
              year: String(s.year),
              semester: String(s.semester),
              section: s.section,
              email: s.email,
              phone: s.phone,
              teamId: s.teamId,
            },
            days: daysToFormRows(s.days, event.sessions).map(({ date, sessionId, startTime, endTime }) => ({ date, sessionId, startTime, endTime })),
          }}
        />
      </div>
    </Container>
  );
}
