import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Staff login" };

/** Placeholder — coordinator/admin login (Supabase) is built in Phase 2. */
export default function LoginPage() {
  return (
    <ComingSoon
      phase={2}
      title="Staff login"
      description="Coordinators, admins and faculty will sign in here to verify submissions and issue letters."
    />
  );
}
