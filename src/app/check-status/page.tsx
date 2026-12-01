import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Check status" };

/** Placeholder — the real status tracker (roll no + reference no) is built in Phase 4. */
export default function CheckStatusPage() {
  return (
    <ComingSoon
      phase={4}
      title="Check your submission status"
      description="Enter your roll number and reference number to see whether your attendance is Pending, Verified, Approved or has a letter ready."
    />
  );
}
