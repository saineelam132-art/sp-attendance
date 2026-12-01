import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Submit attendance" };

/** Placeholder — the volunteer form with live letter preview is built in Phase 3. */
export default function SubmitAttendancePage() {
  return (
    <ComingSoon
      phase={3}
      title="Submit volunteer attendance"
      description="A short phone-friendly form for your details, team and the days you worked, with a live preview of your letter."
    />
  );
}
