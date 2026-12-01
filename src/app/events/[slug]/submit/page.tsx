import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/Container";
import { getEventBySlug, isSubmissionOpen } from "@/lib/events";
import { formatDateTime, todayInIndia } from "@/lib/format";
import { getLetterTemplate, signersFromSettings } from "@/lib/letters/data";
import { getFormReferenceData } from "@/lib/reference-data";
import { SubmitForm } from "./SubmitForm";

export const metadata: Metadata = { title: "Submit volunteer attendance" };

/** VOLUNTEER FORM PAGE — /events/<slug>/submit */
export default async function SubmitAttendancePage(props: PageProps<"/events/[slug]/submit">) {
  const { slug } = await props.params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const header = (
    <>
      <Link href={`/events/${event.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← {event.name}
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">Submit volunteer attendance</h1>
    </>
  );

  if (!isSubmissionOpen(event)) {
    return (
      <Container className="py-8">
        {header}
        <p className="mt-6 rounded-2xl bg-flame-50 p-5 text-flame-800">
          Submissions for this event are not open right now. They are accepted from{" "}
          <strong>{formatDateTime(event.submissionOpensAt)}</strong> to <strong>{formatDateTime(event.submissionClosesAt)}</strong>.
        </p>
      </Container>
    );
  }

  const [{ branches, sections, settings }, template] = await Promise.all([getFormReferenceData(), getLetterTemplate("personal", event.id)]);

  return (
    <Container className="py-8">
      {header}
      <p className="mt-2 text-slate-600">
        Takes about 2 minutes. Open until <strong>{formatDateTime(event.submissionClosesAt)}</strong>.
      </p>
      <div className="mt-6">
        <SubmitForm
          event={event}
          branches={branches}
          sections={sections}
          settings={settings}
          today={todayInIndia()}
          template={template}
          signers={signersFromSettings(settings)}
        />
      </div>
    </Container>
  );
}
