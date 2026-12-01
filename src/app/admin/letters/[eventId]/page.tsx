import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmissionStatusBadge } from "@/components/StatusBadge";
import { formatDays, yearLabel } from "@/lib/attendance";
import { requireStaff, staffCanSeeEvent } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getEventLetters, type IssuedLetter } from "@/lib/letters/issued";
import { loadEventLetterContext, sectionGroups } from "@/lib/letters/issue";
import { IssueButton, IssueProvider, TeamSignatureForm } from "./LetterButtons";

export const metadata: Metadata = { title: "Letters" };

/**
 * LETTERS for one event.
 * Admins issue letters; coordinators (their events) and faculty can download.
 */
export default async function EventLettersPage(props: PageProps<"/admin/letters/[eventId]">) {
  const staff = await requireStaff();
  const { eventId } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound();

  // Coordinators may only open events they're assigned to.
  if (!(await staffCanSeeEvent(staff, eventId))) notFound();

  const ctx = await loadEventLetterContext(eventId);
  if (!ctx) notFound();
  const letters = await getEventLetters(eventId);
  const isAdmin = staff.role === "admin";

  const personalBySub = new Map(letters.filter((l) => l.kind === "personal").map((l) => [l.submissionId, l]));
  const teamLetter = new Map(letters.filter((l) => l.kind === "team").map((l) => [l.teamId, l]));
  const groups = sectionGroups(ctx);
  const sectionLetter = (g: (typeof groups)[number]) =>
    letters.find((l) => l.kind === "section" && l.branchId === g.branchId && l.year === g.year && l.section === g.section);
  const withoutLetter = ctx.ready.filter((s) => !personalBySub.has(s.id)).length;
  const unsent = letters.filter((l) => l.kind === "personal" && !l.emailedAt).length;
  const unapproved = letters.filter((l) => !l.facultyApproval).map((l) => l.id);
  const isFaculty = staff.role === "faculty";

  return (
    <div className="space-y-8">
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm font-semibold text-ice-800 hover:underline">
        ← Dashboard
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Letters: {ctx.event.name}</h1>
          <p className="text-sm text-slate-600">
            {ctx.ready.length} approved volunteer{ctx.ready.length === 1 ? "" : "s"}. Only approved entries get letters.
            {isAdmin && (
              <>
                {" "}
                Wording: <Link href={`/admin/letters?event=${eventId}`} className="font-semibold text-ice-800 underline">edit letter templates</Link>.
              </>
            )}
          </p>
        </div>
      </div>

      <IssueProvider eventId={eventId}>
        {/* ---------------- Downloads & exports ---------------- */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-navy-100 bg-ice-50 p-4">
          <p className="w-full text-sm font-semibold text-navy-900">Download everything</p>
          {letters.length > 0 ? (
            <>
              <a href={`/admin/letters/${eventId}/zip?format=pdf`} className="inline-flex min-h-11 items-center rounded-full bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800">
                All letters (PDF, ZIP)
              </a>
              <a href={`/admin/letters/${eventId}/zip?format=docx`} className="inline-flex min-h-11 items-center rounded-full border-2 border-navy-900 px-4 text-sm font-semibold text-navy-900 hover:bg-white">
                All letters (Word, ZIP)
              </a>
            </>
          ) : (
            <span className="text-sm text-slate-600">No letters issued yet.</span>
          )}
          <a href={`/admin/export/${eventId}?format=xlsx`} className="inline-flex min-h-11 items-center rounded-full border-2 border-navy-900 px-4 text-sm font-semibold text-navy-900 hover:bg-white">
            Volunteer list (Excel)
          </a>
          <a href={`/admin/export/${eventId}?format=csv`} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-ice-800 hover:bg-white">
            CSV
          </a>
          {isAdmin && unsent > 0 && (
            <IssueButton task="email" target="unsent" tone="primary" confirmText={`Email ${unsent} volunteer(s) their personal letter as a PDF?`}>
              Email {unsent} letter{unsent === 1 ? "" : "s"} to volunteers
            </IssueButton>
          )}
          {isFaculty && unapproved.length > 0 && (
            <IssueButton task="approve" ids={unapproved} tone="primary" confirmText={`Digitally approve all ${unapproved.length} letter(s)? Your name will appear on them.`}>
              Approve all {unapproved.length} letters
            </IssueButton>
          )}
        </div>

        {isAdmin && ctx.ready.length > 0 && (
          <div className="rounded-2xl border border-flame-300 bg-flame-50 p-4">
            <p className="font-semibold text-navy-900">One click: personal letters for everyone who doesn&apos;t have one yet, plus fresh team and section letters.</p>
            <div className="mt-3">
              <IssueButton what="everything" target="all" confirmText="Issue all letters for this event? Existing team and section letters will be replaced with fresh copies.">
                Issue all letters
              </IssueButton>
            </div>
          </div>
        )}

        {/* ---------------- Personal ---------------- */}
        <Section title="Personal letters" subtitle={`${ctx.ready.length - withoutLetter} of ${ctx.ready.length} issued`}>
          {isAdmin && withoutLetter > 0 && (
            <IssueButton what="personal" target="new">
              Issue {withoutLetter} new personal letter{withoutLetter === 1 ? "" : "s"}
            </IssueButton>
          )}
          <ul className="divide-y divide-navy-100 rounded-xl border border-navy-100 bg-white">
            {ctx.ready.map((s) => {
              const l = personalBySub.get(s.id);
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div>
                    <p className="font-semibold text-navy-900">{s.fullName}</p>
                    <p className="text-xs text-slate-600">
                      {yearLabel(s.year)}, {s.branchCode} {s.section} · {s.teamName} · {formatDays(s.totalDays)} day(s)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <SubmissionStatusBadge status={s.status} />
                    {l && <Downloads letter={l} />}
                    {l && (
                      <span className="text-xs text-slate-600">
                        {l.emailedAt ? `Emailed ${formatDateTime(l.emailedAt)}` : "Not emailed"}
                      </span>
                    )}
                    {isAdmin && l && (
                      <IssueButton task="email" target={l.id} tone="plain">
                        {l.emailedAt ? "Email again" : "Email"}
                      </IssueButton>
                    )}
                    {isFaculty && l && !l.facultyApproval && (
                      <IssueButton task="approve" ids={[l.id]} tone="navy">
                        Approve
                      </IssueButton>
                    )}
                    {isAdmin && (
                      <IssueButton what="personal" target={s.id} tone="plain" confirmText={l ? "Re-issue this letter? The old QR code will say it was replaced." : undefined}>
                        {l ? "Re-issue" : "Issue"}
                      </IssueButton>
                    )}
                  </div>
                </li>
              );
            })}
            {ctx.ready.length === 0 && <li className="p-4 text-sm text-slate-600">No approved volunteers yet.</li>}
          </ul>
        </Section>

        {/* ---------------- Team ---------------- */}
        <Section title="Team letters" subtitle="FROM the team coordinator · TO the chapter Faculty Advisor · CC the HOD">
          <ul className="space-y-3">
            {ctx.event.teams.map((t) => {
              const count = ctx.ready.filter((s) => s.teamId === t.id).length;
              const l = teamLetter.get(t.id);
              return (
                <li key={t.id} className="space-y-2 rounded-xl border border-navy-100 bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-navy-900">{t.name}</p>
                      <p className="text-xs text-slate-600">
                        {count} approved · FROM {t.coordinatorName || <span className="text-red-700">no coordinator name set (edit the event)</span>}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {l && <Downloads letter={l} />}
                      {isFaculty && l && !l.facultyApproval && (
                        <IssueButton task="approve" ids={[l.id]} tone="navy">
                          Approve
                        </IssueButton>
                      )}
                      {isAdmin && count > 0 && (
                        <IssueButton what="team" target={t.id} tone={l ? "plain" : "primary"}>
                          {l ? "Re-issue" : "Issue team letter"}
                        </IssueButton>
                      )}
                    </div>
                  </div>
                  {isAdmin && <TeamSignatureForm eventId={eventId} teamId={t.id} hasSignature={Boolean(t.coordinatorSignaturePath)} />}
                </li>
              );
            })}
          </ul>
        </Section>

        {/* ---------------- Section ---------------- */}
        <Section title="Section-wise letters" subtitle="FROM the President · TO the section's Faculty Advisor · CC the branch HOD">
          <ul className="divide-y divide-navy-100 rounded-xl border border-navy-100 bg-white">
            {groups.map((g) => {
              const l = sectionLetter(g);
              const fa = ctx.sections.find((c) => c.branchId === g.branchId && c.year === g.year && c.section === g.section)?.facultyAdvisorName;
              return (
                <li key={g.key} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div>
                    <p className="font-semibold text-navy-900">{g.label}</p>
                    <p className="text-xs text-slate-600">
                      {g.volunteers.length} student{g.volunteers.length === 1 ? "" : "s"} · TO {fa || <span className="text-red-700">no Faculty Advisor set</span>}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {l && <Downloads letter={l} />}
                    {isFaculty && l && !l.facultyApproval && (
                      <IssueButton task="approve" ids={[l.id]} tone="navy">
                        Approve
                      </IssueButton>
                    )}
                    {isAdmin && (
                      <IssueButton what="section" target={g.key} tone={l ? "plain" : "primary"}>
                        {l ? "Re-issue" : "Issue section letter"}
                      </IssueButton>
                    )}
                  </div>
                </li>
              );
            })}
            {groups.length === 0 && <li className="p-4 text-sm text-slate-600">No approved volunteers yet.</li>}
          </ul>
          {!ctx.settings.presidentName && (
            <p className="text-sm text-red-700">
              The President&apos;s name isn&apos;t set yet — add it in <Link href="/admin/settings" className="underline">Settings</Link> before issuing section letters.
            </p>
          )}
        </Section>
      </IssueProvider>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-bold text-navy-900">{title}</h2>
        <p className="text-sm text-slate-600">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function Downloads({ letter }: { letter: IssuedLetter }) {
  return (
    <span className="flex flex-wrap items-center gap-1 text-xs">
      <span className="text-slate-500" title={`Issued ${formatDateTime(letter.issuedAt)} by ${letter.issuedByName}`}>
        {letter.referenceNo}
      </span>
      {letter.facultyApproval && (
        <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-800" title={`Approved ${formatDateTime(letter.facultyApproval.at)}`}>
          ✓ Approved by {letter.facultyApproval.name}
        </span>
      )}
      <a href={`/letters/${letter.referenceNo}/pdf`} target="_blank" rel="noopener" className="inline-flex min-h-9 items-center rounded-full bg-navy-900 px-3 font-semibold text-white hover:bg-navy-800">
        PDF
      </a>
      <a href={`/letters/${letter.referenceNo}/docx`} className="inline-flex min-h-9 items-center rounded-full border border-navy-900 px-3 font-semibold text-navy-900 hover:bg-navy-50">
        Word
      </a>
    </span>
  );
}
