import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Verify a letter" };

/** Placeholder — the QR-code verification page is built in Phase 5. */
export default function VerifyPage() {
  return (
    <ComingSoon
      phase={5}
      title="Verify an On-Duty letter"
      description="Scan the QR code on a letter (or enter its reference number) to confirm it was genuinely issued by the ISHRAE Student Chapter."
    />
  );
}
