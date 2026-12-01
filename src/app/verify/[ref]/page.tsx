import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";
import { ShieldCheckIcon } from "@/components/icons";
import { formatDateTime } from "@/lib/format";
import { findLetterByRef } from "@/lib/letters/issued";
import { LETTER_KIND_LABELS } from "@/lib/letters/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Verify letter", robots: { index: false } };

type Volunteer = { name: string; dates: string; days: string };

/**
 * PUBLIC LETTER CHECK — the page a letter's QR code opens.
 * Shows only what's needed to trust the letter: names, event and dates.
 * Never roll numbers, phone numbers or emails.
 */
export default async function VerifyLetterPage(props: PageProps<"/verify/[ref]">) {
  const { ref } = await props.params;
  const letter = isSupabaseConfigured ? await findLetterByRef(decodeURIComponent(ref)) : null;
  const s = (letter?.publicSummary ?? {}) as Record<string, unknown>;
  const volunteers = (s.volunteers as Volunteer[] | undefined) ?? [];

  return (
    <Container className="py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        {!letter ? (
          <div role="alert" className="rounded-2xl border-2 border-red-300 bg-red-50 p-6">
            <p className="text-2xl font-bold text-red-800">✗ Not found</p>
            <p className="mt-2 text-red-900">
              We have no letter with reference number <strong>{decodeURIComponent(ref).toUpperCase()}</strong>. This letter may not be genuine.
              Please contact the ISHRAE Student Chapter.
            </p>
          </div>
        ) : !letter.isCurrent ? (
          <div role="alert" className="rounded-2xl border-2 border-flame-400 bg-flame-50 p-6">
            <p className="text-2xl font-bold text-flame-800">⚠ Replaced by a newer letter</p>
            <p className="mt-2 text-navy-900">
              This letter was genuinely issued, but its details were later corrected.
              {letter.replacedByRef && (
                <>
                  {" "}
                  Please use the newer letter:{" "}
                  <Link href={`/verify/${letter.replacedByRef}`} className="font-semibold underline">
                    {letter.replacedByRef}
                  </Link>
                  .
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-green-400 bg-green-50 p-6">
            <p className="flex items-center gap-2 text-2xl font-bold text-green-800">
              <ShieldCheckIcon className="size-8" /> This letter is genuine
            </p>
            <p className="mt-2 text-green-900">Issued by the ISHRAE Student Chapter, GVPCE.</p>
          </div>
        )}

        {letter && (
          <section className="space-y-4 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Item label="Reference no." value={letter.referenceNo} />
              <Item label="Type" value={LETTER_KIND_LABELS[letter.kind]} />
              <Item label="Event" value={String(s.eventName ?? "")} />
              <Item label="Issued on" value={formatDateTime(letter.issuedAt)} />
              {typeof s.issuedTo === "string" && <Item label="Issued to" value={s.issuedTo} />}
              {typeof s.class === "string" && <Item label="Class" value={s.class} />}
              {typeof s.team === "string" && <Item label="Team" value={s.team} />}
              {typeof s.dates === "string" && <Item label="Dates" value={`${s.dates} (${String(s.totalDays)} day(s))`} />}
              {letter.facultyApproval && (
                <Item label="Digitally approved by" value={`${letter.facultyApproval.name}, Faculty Advisor — ${formatDateTime(letter.facultyApproval.at)}`} />
              )}
            </dl>
            {volunteers.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-navy-900 uppercase">Students on this letter ({volunteers.length})</h2>
                <ul className="mt-2 divide-y divide-navy-100 rounded-xl border border-navy-100 text-sm">
                  {volunteers.map((v, i) => (
                    <li key={i} className="flex flex-wrap justify-between gap-2 px-3 py-2">
                      <span className="font-medium">{v.name}</span>
                      <span className="text-slate-600">
                        {v.dates} · {v.days} day(s)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-slate-500">Compare these details with the printed letter. If anything differs, the letter may have been altered.</p>
          </section>
        )}
        <Link href="/verify" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
          Check another letter
        </Link>
      </div>
    </Container>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-slate-500 uppercase">{label}</dt>
      <dd className="font-medium text-navy-900">{value}</dd>
    </div>
  );
}
