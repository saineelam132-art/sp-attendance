/**
 * LETTER MODEL — one description of a letter that three "renderers" draw:
 *   • HTML (the live preview on screen)  → components/letters/LetterView.tsx
 *   • PDF                                 → lib/letters/pdf.tsx
 *   • Word (.docx)                        → lib/letters/docx.ts
 * Because they all read the same LetterDoc, they always say the same thing.
 * Issued letters are saved in the database as a LetterDoc (frozen copy).
 */

export type LetterKind = "personal" | "team" | "section";

export const LETTER_KIND_LABELS: Record<LetterKind, string> = {
  personal: "Personal letter",
  team: "Team letter",
  section: "Section-wise letter",
};

/** A signature block at the bottom: image (optional), name, title lines. */
export interface SignatureBlock {
  /** Small label above, e.g. "Recommended by" (empty for the main signer). */
  label: string;
  name: string;
  titleLines: string[];
  /** Path of the signature image in the private "signatures" bucket, if uploaded. */
  imagePath?: string | null;
}

export interface LetterColumn {
  label: string;
  /** Relative width (all widths are added up and shared out). */
  width: number;
  align?: "left" | "center";
}

export interface LetterDoc {
  kind: LetterKind;
  referenceNo: string;
  from: string[];
  date: string;
  to: string[];
  cc: string[];
  salutation: string;
  subject: string;
  paragraphs: string[];
  table: {
    columns: LetterColumn[];
    rows: string[][];
    /** Optional last row, e.g. "Total" … "2.5" */
    total?: { label: string; value: string };
  };
  closing: string[];
  signatures: SignatureBlock[];
  /** Personal letters: "Verified by: …" printed next to the QR code. */
  verifiedBy?: string;
  /** Added when drawing (not saved): "Digitally approved by … on …". */
  approvalNote?: string;
}

/** The editable wording of one kind of letter. */
export interface LetterTemplate {
  kind: LetterKind;
  /** null = default for all events */
  eventId: string | null;
  salutation: string;
  subject: string;
  body: string;
  closing: string;
  showPresident: boolean;
  showFacultyAdvisor: boolean;
}
