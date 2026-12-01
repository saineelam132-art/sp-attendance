/**
 * LETTER PREVIEW — shows a PersonalLetter as it will look on A4 paper.
 * Used live on the volunteer form; the PDF (Phase 5) uses the same data.
 */
import Image from "next/image";
import type { PersonalLetter } from "@/lib/letters/personal";
import { SITE } from "@/lib/site";

export function LetterPreview({ letter }: { letter: PersonalLetter }) {
  return (
    <article
      aria-label="Letter preview"
      className="mx-auto w-full max-w-[640px] bg-white p-5 font-serif text-[13px] leading-snug text-black shadow-lg ring-1 ring-slate-200 sm:p-8 sm:text-sm"
    >
      {/* Letterhead */}
      <Image src={SITE.bannerPath} alt="GVPCE letterhead" width={2000} height={139} className="h-auto w-full" />
      <p className="mt-1 border-b-2 border-navy-900 pb-1 text-center font-sans text-xs font-bold tracking-wide text-navy-900 uppercase">
        {SITE.chapterName}
      </p>

      <Block title="FROM:" lines={letter.from} />
      <p className="mt-3">
        <strong>Date:</strong> {letter.date}
      </p>
      <Block title="TO:" lines={letter.to} />
      <Block title="CC:" lines={letter.cc} />

      <p className="mt-4 font-bold">{letter.salutation}</p>
      <p className="mt-2 font-bold">{letter.subject}</p>
      {letter.paragraphs.map((p) => (
        <p key={p} className="mt-2 text-justify">
          {p}
        </p>
      ))}

      <table className="mt-3 w-full border-collapse text-left">
        <thead>
          <tr className="bg-sky-100/70">
            <th className="border border-black px-1.5 py-1 text-center">S. No.</th>
            <th className="border border-black px-1.5 py-1">Date</th>
            <th className="border border-black px-1.5 py-1">Session / Time</th>
            <th className="border border-black px-1.5 py-1 text-center">No. of Days</th>
          </tr>
        </thead>
        <tbody>
          {letter.table.length === 0 ? (
            <tr>
              <td colSpan={4} className="border border-black px-1.5 py-2 text-center text-slate-500">
                [Add the days you worked]
              </td>
            </tr>
          ) : (
            letter.table.map((r) => (
              <tr key={r.sNo}>
                <td className="border border-black px-1.5 py-1 text-center">{r.sNo}</td>
                <td className="border border-black px-1.5 py-1">{r.date}</td>
                <td className="border border-black px-1.5 py-1">{r.session}</td>
                <td className="border border-black px-1.5 py-1 text-center">{r.days}</td>
              </tr>
            ))
          )}
          <tr className="font-bold">
            <td colSpan={3} className="border border-black px-1.5 py-1 text-right">
              Total
            </td>
            <td className="border border-black px-1.5 py-1 text-center">{letter.totalDays}</td>
          </tr>
        </tbody>
      </table>

      <div className="mt-4">
        {letter.closing.map((line, i) => (line ? <p key={i}>{line}</p> : <div key={i} className="h-3" />))}
      </div>

      {/* Verification strip */}
      <div className="mt-5 flex items-center gap-3 border-t border-dashed border-slate-400 pt-3 text-xs">
        <div
          aria-label="QR code (added when the letter is issued)"
          className="flex size-16 shrink-0 items-center justify-center border border-dashed border-slate-400 text-center font-sans text-[10px] text-slate-500"
        >
          QR code
        </div>
        <div>
          <p>{letter.verifiedBy}</p>
          <p className="mt-1">Ref. No.: {letter.referenceNo}</p>
          <p className="mt-1 text-slate-600">Scan the QR code to check this letter is genuine.</p>
        </div>
      </div>
    </article>
  );
}

function Block({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="mt-3">
      <p className="font-bold">{title}</p>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}
