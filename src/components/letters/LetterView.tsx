/**
 * LETTER VIEW — draws a LetterDoc on screen, looking like the A4 letter.
 * Used for live previews (volunteer form, template editor).
 * The PDF (lib/letters/pdf.tsx) and Word file (lib/letters/docx.ts) draw the
 * same LetterDoc, so all three match.
 */
import Image from "next/image";
import type { LetterDoc } from "@/lib/letters/types";
import { SITE } from "@/lib/site";

export function LetterView({ doc, qrDataUrl }: { doc: LetterDoc; qrDataUrl?: string }) {
  const totalWidth = doc.table.columns.reduce((s, c) => s + c.width, 0);

  return (
    <article
      aria-label="Letter preview"
      className="mx-auto w-full max-w-[680px] bg-white p-5 font-serif text-[13px] leading-snug text-black shadow-lg ring-1 ring-slate-200 sm:p-8 sm:text-sm"
    >
      {/* Letterhead */}
      <Image src={SITE.bannerPath} alt="GVPCE letterhead" width={2000} height={139} className="h-auto w-full" />
      <p className="mt-1 border-b-2 border-navy-900 pb-1 text-center font-sans text-xs font-bold tracking-wide text-navy-900 uppercase">
        {SITE.chapterName}
      </p>

      <Block title="FROM:" lines={doc.from} />
      <p className="mt-3">
        <strong>Date:</strong> {doc.date}
      </p>
      <Block title="TO:" lines={doc.to} />
      {doc.cc.length > 0 && <Block title="CC:" lines={doc.cc} />}

      <p className="mt-4 font-bold">{doc.salutation}</p>
      <p className="mt-2 font-bold">{doc.subject}</p>
      {doc.paragraphs.map((p, i) => (
        <p key={i} className="mt-2 text-justify">
          {p}
        </p>
      ))}

      {/* tabIndex lets keyboard users scroll the table sideways on small screens */}
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Table of dates">
        <table className="w-full min-w-[420px] border-collapse text-left text-[12px] sm:text-[13px]">
          <colgroup>
            {doc.table.columns.map((c) => (
              <col key={c.label} style={{ width: `${(c.width / totalWidth) * 100}%` }} />
            ))}
          </colgroup>
          <thead>
            <tr className="bg-sky-100/70">
              {doc.table.columns.map((c) => (
                <th key={c.label} className={`border border-black px-1.5 py-1 ${c.align === "center" ? "text-center" : ""}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {doc.table.rows.length === 0 ? (
              <tr>
                <td colSpan={doc.table.columns.length} className="border border-black px-1.5 py-2 text-center text-slate-500">
                  [No entries yet]
                </td>
              </tr>
            ) : (
              doc.table.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c} className={`border border-black px-1.5 py-1 ${doc.table.columns[c]?.align === "center" ? "text-center" : ""}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
            {doc.table.total && (
              <tr className="font-bold">
                <td colSpan={doc.table.columns.length - 1} className="border border-black px-1.5 py-1 text-right">
                  {doc.table.total.label}
                </td>
                <td className="border border-black px-1.5 py-1 text-center">{doc.table.total.value}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        {doc.closing.map((line, i) => (line ? <p key={i}>{line}</p> : <div key={i} className="h-3" />))}
      </div>

      {/* Signatures: the main signer first, then any "Recommended by" blocks */}
      <div className="mt-2 flex flex-wrap gap-x-10 gap-y-4">
        {doc.signatures.map((s, i) => (
          <div key={i} className="min-w-[150px]">
            {s.label && <p className="text-xs italic">{s.label}</p>}
            {s.imagePath ? (
              <div className="flex h-10 items-end font-sans text-[10px] text-slate-400">[signature image]</div>
            ) : (
              i > 0 && <div className="h-10" />
            )}
            <p>{s.name}</p>
            {s.titleLines.map((t, j) => (
              <p key={j}>{t}</p>
            ))}
          </div>
        ))}
      </div>

      {/* Verification strip */}
      <div className="mt-5 flex items-center gap-3 border-t border-dashed border-slate-400 pt-3 text-xs">
        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL
          <img src={qrDataUrl} alt="QR code" className="size-16" />
        ) : (
          <div className="flex size-16 shrink-0 items-center justify-center border border-dashed border-slate-400 text-center font-sans text-[10px] text-slate-500">
            QR code
          </div>
        )}
        <div>
          {doc.verifiedBy && <p>{doc.verifiedBy}</p>}
          <p className="mt-1">Ref. No.: {doc.referenceNo}</p>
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
      {lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
    </div>
  );
}
