import "server-only";
import { loadLetterAssets } from "./assets";
import { renderLetterDocx } from "./docx";
import { letterForRendering, type IssuedLetter } from "./issued";
import { renderLetterPdf } from "./pdf";

export type LetterFormat = "pdf" | "docx";

export const CONTENT_TYPES: Record<LetterFormat, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** "Personal letter — K. Likitha Reddy" → "LTR26-ABC123-Personal-letter-K-Likitha-Reddy" */
export function letterFileBase(letter: IssuedLetter): string {
  const safe = letter.title.replace(/[^A-Za-z0-9 .-]+/g, " ").replace(/[\s.]+/g, "-").replace(/^-+|-+$/g, "");
  return `${letter.referenceNo}-${safe}`.slice(0, 120);
}

/** Draws one issued letter as a PDF or Word file. */
export async function renderLetterFile(letter: IssuedLetter, format: LetterFormat): Promise<{ filename: string; data: Buffer }> {
  const doc = letterForRendering(letter); // frozen letter + any Faculty Advisor approval line
  const assets = await loadLetterAssets(doc);
  const data = format === "pdf" ? await renderLetterPdf(doc, assets) : await renderLetterDocx(doc, assets);
  return { filename: `${letterFileBase(letter)}.${format}`, data };
}
