import "server-only";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { LetterAssets } from "./assets";
import type { LetterDoc } from "./types";

/**
 * WORD RENDERER — draws a LetterDoc as a .docx file, so a faculty member
 * can make a small change if they ask for one. Same content as the PDF.
 */

const FONT = "Times New Roman";
const SIZE = 22; // docx sizes are in half-points: 22 = 11 pt

const text = (t: string, opts: { bold?: boolean; italics?: boolean; size?: number } = {}) =>
  new TextRun({ text: t, font: FONT, size: opts.size ?? SIZE, bold: opts.bold, italics: opts.italics });

const line = (t: string, opts: { bold?: boolean; spaceBefore?: number } = {}) =>
  new Paragraph({ children: [text(t, { bold: opts.bold })], spacing: { before: opts.spaceBefore ?? 0, after: 0 } });

function block(title: string, lines: string[]): Paragraph[] {
  return [line(title, { bold: true, spaceBefore: 160 }), ...lines.map((l) => line(l))];
}

const BORDER = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const CELL_BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };

export async function renderLetterDocx(doc: LetterDoc, assets: LetterAssets): Promise<Buffer> {
  const pageWidthTwips = 9360; // A4 width minus 1-inch margins, in twentieths of a point
  const totalWidth = doc.table.columns.reduce((sum, c) => sum + c.width, 0);
  const colTwips = doc.table.columns.map((c) => Math.round((c.width / totalWidth) * pageWidthTwips));

  const cell = (t: string, i: number, opts: { header?: boolean; bold?: boolean } = {}) =>
    new TableCell({
      borders: CELL_BORDERS,
      width: { size: colTwips[i], type: WidthType.DXA },
      shading: opts.header ? { type: ShadingType.CLEAR, color: "auto", fill: "DBEAF5" } : undefined,
      children: [
        new Paragraph({
          alignment: doc.table.columns[i]?.align === "center" ? AlignmentType.CENTER : AlignmentType.LEFT,
          children: [text(t, { bold: opts.header || opts.bold, size: 21 })],
        }),
      ],
    });

  const rows: TableRow[] = [
    new TableRow({ tableHeader: true, children: doc.table.columns.map((c, i) => cell(c.label, i, { header: true })) }),
    ...doc.table.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((v, i) => cell(v, i)) })),
  ];
  if (doc.table.total) {
    const last = doc.table.columns.length - 1;
    rows.push(
      new TableRow({
        children: [
          new TableCell({
            borders: CELL_BORDERS,
            columnSpan: last,
            children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [text(doc.table.total.label, { bold: true, size: 21 })] })],
          }),
          cell(doc.table.total.value, last, { bold: true }),
        ],
      }),
    );
  }

  const signatureParas: Paragraph[] = [];
  doc.signatures.forEach((sig) => {
    signatureParas.push(new Paragraph({ spacing: { before: 200 }, children: sig.label ? [text(sig.label, { italics: true, size: 18 })] : [] }));
    const img = sig.imagePath ? assets.signatures[sig.imagePath] : undefined;
    if (img) {
      signatureParas.push(new Paragraph({ children: [new ImageRun({ type: img.format, data: img.data, transformation: { width: 120, height: 40 } })] }));
    }
    signatureParas.push(line(sig.name), ...sig.titleLines.map((t) => line(t)));
  });

  const document = new Document({
    creator: "ISHRAE Student Chapter, GVPCE",
    title: doc.subject,
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 720, bottom: 720, left: 1273, right: 1273 } } },
        children: [
          new Paragraph({ children: [new ImageRun({ type: "png", data: assets.banner, transformation: { width: 620, height: 43 } })] }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: "0B2545", space: 2 } },
            children: [new TextRun({ text: "ISHRAE STUDENT CHAPTER", font: "Arial", size: 18, bold: true, color: "0B2545" })],
          }),
          ...block("FROM:", doc.from),
          new Paragraph({ spacing: { before: 160 }, children: [text("Date: ", { bold: true }), text(doc.date)] }),
          ...block("TO:", doc.to),
          ...(doc.cc.length ? block("CC:", doc.cc) : []),
          line(doc.salutation, { bold: true, spaceBefore: 240 }),
          line(doc.subject, { bold: true, spaceBefore: 120 }),
          ...doc.paragraphs.map((p) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 120 }, children: [text(p)] })),
          new Paragraph({ spacing: { before: 120 }, children: [] }),
          new Table({ width: { size: pageWidthTwips, type: WidthType.DXA }, columnWidths: colTwips, rows }),
          new Paragraph({ spacing: { before: 200 }, children: [] }),
          ...doc.closing.map((l) => line(l)),
          ...signatureParas,
          new Paragraph({
            spacing: { before: 300 },
            border: { top: { style: BorderStyle.DASHED, size: 4, color: "777777", space: 4 } },
            children: [new ImageRun({ type: "png", data: assets.qr, transformation: { width: 70, height: 70 } })],
          }),
          ...(doc.verifiedBy ? [new Paragraph({ children: [text(doc.verifiedBy, { size: 18 })] })] : []),
          ...(doc.approvalNote ? [new Paragraph({ children: [text(doc.approvalNote, { size: 18, bold: true })] })] : []),
          new Paragraph({ children: [text(`Ref. No.: ${doc.referenceNo}`, { size: 18 })] }),
          new Paragraph({ children: [text(`Scan the QR code or visit ${assets.verifyUrl} to check this letter is genuine.`, { size: 18 })] }),
        ],
      },
    ],
  });

  return Packer.toBuffer(document);
}
